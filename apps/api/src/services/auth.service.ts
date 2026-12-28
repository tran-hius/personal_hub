import type { LoginInput, Session } from '@personal-hub/shared';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import { AppError } from '../utils/app-error.ts';
import { deviceName } from '../utils/device-name.ts';
import { ACCESS_TOKEN_SECONDS, type AccessTokenService } from './access-token.service.ts';
import type { AuditService } from './audit.service.ts';
import type { KnownDeviceService } from './known-device.service.ts';
import type { PasswordCheckService } from './password-check.service.ts';
import type { PasswordGuard } from './password-guard.service.ts';
import type { TwoFactorService } from './two-factor.service.ts';
import type { SessionService, StartedSession } from './session.service.ts';

type Dependencies = {
  admins: AdminRepository;
  passwordCheck: PasswordCheckService;
  passwordGuard: PasswordGuard;
  devices: KnownDeviceService;
  sessions: SessionService;
  accessTokens: AccessTokenService;
  twoFactor: TwoFactorService;
  audit: AuditService;
  events: SecurityEvents;
};
export type Client = {
  /** Khóa đếm của địa chỉ mạng, lấy từ `identifyClient`. */
  network: string;
  /** Mã trong cookie của trình duyệt từng đăng nhập đúng. */
  deviceToken?: string | null;
  userAgent?: string | undefined;
};
export type SignedIn = { session: Session; refreshToken: string; deviceToken: string };
type Tokens = { refreshToken: string | null; deviceToken?: string | null };

export class AuthService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  /** Thiết bị quen có bộ đếm riêng, để người lạ nhập sai không khóa được chủ trang. */
  async login(
    { username, password, code }: LoginInput,
    { network, deviceToken = null, userAgent }: Client,
  ): Promise<SignedIn> {
    const { devices, passwordCheck, passwordGuard, twoFactor, sessions, audit, events } =
      this.#dependencies;
    const device = await devices.recognize(deviceToken);
    const limit = passwordGuard.forLogin(network, device);
    const { admin } = await passwordCheck.check({ limit, username, password });
    if (admin)
      await twoFactor
        .verify(admin, code, passwordGuard.forCode(device))
        .catch((error: unknown) => this.#reportSecondStep(device, error));
    const started = admin && (await sessions.start(admin, deviceName(userAgent)));
    if (!started) {
      events.note('failed_logins');
      await audit.recordFailedLogin();
      throw new AppError('INVALID_CREDENTIALS');
    }

    if (device === null) events.note('new_device');
    await audit.record({ action: 'login', actor: 'owner', result: 'success' });
    return this.#signedIn(admin.username, started, deviceToken);
  }

  async refresh({ refreshToken, deviceToken = null }: Tokens): Promise<SignedIn> {
    if (!refreshToken) throw new AppError('UNAUTHENTICATED');

    const { admins, sessions } = this.#dependencies;
    const result = await sessions.renew(refreshToken);
    if (result.status === 'reused') await this.#reportReuse();
    const admin = await admins.find();
    if (result.status !== 'renewed' || !admin) throw new AppError('UNAUTHENTICATED');
    return this.#signedIn(admin.username, result, deviceToken);
  }

  async logout(refreshToken: string | null): Promise<void> {
    if (!refreshToken) return;

    const { sessions, audit } = this.#dependencies;
    const status = await sessions.end(refreshToken);
    if (status === 'reused') await this.#reportReuse();
    if (status === 'usable')
      await audit.record({ action: 'logout', actor: 'owner', result: 'success' });
  }

  /** Máy lạ biết mật khẩu thì luôn để lại dấu vết, kể cả khi nó dừng ở bước hỏi mã. */
  async #reportSecondStep(device: string | null, error: unknown): Promise<never> {
    const { audit } = this.#dependencies;
    if (device === null)
      await audit.record({ action: 'second_step_failed', actor: 'unknown', result: 'failure' });
    throw error;
  }

  async #reportReuse(): Promise<void> {
    this.#dependencies.events.note('session_reuse');
    await this.#dependencies.audit.recordSessionReuse();
  }

  async #signedIn(
    username: string,
    { refreshToken, sessionId }: StartedSession,
    deviceToken: string | null,
  ): Promise<SignedIn> {
    const { accessTokens, devices } = this.#dependencies;
    const accessToken = await accessTokens.issue(sessionId);
    return {
      session: { accessToken, expiresInSeconds: ACCESS_TOKEN_SECONDS, username },
      refreshToken,
      deviceToken: await devices.remember(deviceToken),
    };
  }
}
