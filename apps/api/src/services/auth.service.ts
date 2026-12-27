import type { LoginInput, Session } from '@personal-hub/shared';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import { AppError } from '../utils/app-error.ts';
import { clientKey } from '../utils/client-key.ts';
import { deviceName } from '../utils/device-name.ts';
import { ACCESS_TOKEN_SECONDS, type AccessTokenService } from './access-token.service.ts';
import type { AuditService } from './audit.service.ts';
import type { PasswordCheckService } from './password-check.service.ts';
import type { SessionService, StartedSession } from './session.service.ts';

type Dependencies = {
  admins: AdminRepository;
  passwordCheck: PasswordCheckService;
  sessions: SessionService;
  accessTokens: AccessTokenService;
  audit: AuditService;
};
export type Client = { ip: string | undefined; userAgent?: string | undefined };
export type SignedIn = { session: Session; refreshToken: string };

export class AuthService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  /** Đếm số lần sai theo địa chỉ mạng của người thử, để người lạ nhập sai không khóa được chủ trang. */
  async login({ username, password }: LoginInput, { ip, userAgent }: Client): Promise<SignedIn> {
    const { passwordCheck, sessions, audit } = this.#dependencies;
    const { admin } = await passwordCheck.check({
      attemptKey: `login:${clientKey(ip)}`,
      username,
      password,
    });
    const started = admin && (await sessions.start(admin.passwordHash, deviceName(userAgent)));
    if (!started) {
      await audit.recordFailedLogin();
      throw new AppError('INVALID_CREDENTIALS');
    }

    await audit.record({ action: 'login', actor: 'owner', result: 'success' });
    return this.#signedIn(admin.username, started);
  }

  async refresh(refreshToken: string | null): Promise<SignedIn> {
    if (!refreshToken) throw new AppError('UNAUTHENTICATED');

    const { admins, sessions, audit } = this.#dependencies;
    const result = await sessions.renew(refreshToken);
    if (result.status === 'reused') await audit.recordSessionReuse();
    const admin = await admins.find();
    if (result.status !== 'renewed' || !admin) throw new AppError('UNAUTHENTICATED');
    return this.#signedIn(admin.username, result);
  }

  async logout(refreshToken: string | null): Promise<void> {
    if (!refreshToken) return;

    const { sessions, audit } = this.#dependencies;
    const status = await sessions.end(refreshToken);
    if (status === 'reused') await audit.recordSessionReuse();
    if (status === 'usable')
      await audit.record({ action: 'logout', actor: 'owner', result: 'success' });
  }

  async #signedIn(
    username: string,
    { refreshToken, sessionId }: StartedSession,
  ): Promise<SignedIn> {
    const accessToken = await this.#dependencies.accessTokens.issue(sessionId);
    return {
      session: { accessToken, expiresInSeconds: ACCESS_TOKEN_SECONDS, username },
      refreshToken,
    };
  }
}
