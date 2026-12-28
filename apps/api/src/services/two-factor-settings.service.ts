import type {
  ConfirmOwnerInput,
  EnableEmailInput,
  EnableTwoFactorInput,
  TwoFactorSetup,
  TwoFactorStatus,
} from '@personal-hub/shared';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import { AppError } from '../utils/app-error.ts';
import type { DeviceSessionService } from './device-session.service.ts';
import type { EmailCodeService } from './email-code.service.ts';
import type { OwnerChangeService } from './owner-change.service.ts';
import type { TwoFactorService } from './two-factor.service.ts';

type Dependencies = {
  admins: AdminRepository;
  ownerChange: OwnerChangeService;
  twoFactor: TwoFactorService;
  emailCodes: EmailCodeService;
  deviceSessions: DeviceSessionService;
  events: SecurityEvents;
};
type TurnedOn = Awaited<ReturnType<TwoFactorService['createWithEmail']>>;
type SessionId = string | null;

/** Bật, tắt 2 lớp và mã dự phòng. Luôn phải nhập lại mật khẩu, và thêm mã. */
export class TwoFactorSettingsService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async status(): Promise<TwoFactorStatus> {
    const { ownerChange, emailCodes } = this.#dependencies;
    const { twoFactor } = await ownerChange.find();
    return {
      enabledAt: twoFactor?.enabledAt.toISOString() ?? null,
      recoveryCodesLeft: twoFactor?.recoveryHashes.length ?? 0,
      hasApp: twoFactor !== null && twoFactor.sealedSecret !== null,
      canEmail: emailCodes.isAvailable,
    };
  }

  async begin(sessionId: SessionId): Promise<TwoFactorSetup> {
    await this.#assertReady(sessionId, { isOn: false });
    return this.#dependencies.twoFactor.begin();
  }

  /** Bật bằng ứng dụng. Trả về các mã dự phòng. */
  enable(sessionId: SessionId, { password, secret, code }: EnableTwoFactorInput) {
    return this.#turnOn(sessionId, password, () =>
      Promise.resolve(this.#dependencies.twoFactor.createWithApp(secret, code)),
    );
  }

  /** Bật bằng email. Trả về các mã dự phòng. */
  enableByEmail(sessionId: SessionId, { password, code }: EnableEmailInput) {
    return this.#turnOn(sessionId, password, () =>
      this.#dependencies.twoFactor.createWithEmail(code),
    );
  }

  /** Các mã dự phòng cũ hết dùng được. */
  async renewCodes(sessionId: SessionId, input: ConfirmOwnerInput): Promise<string[]> {
    await this.#assertReady(sessionId, { isOn: true });
    const { admins, ownerChange, twoFactor } = this.#dependencies;
    const { recoveryCodes, recoveryHashes } = twoFactor.recovery.create();
    await ownerChange.apply({
      admin: await ownerChange.confirm(input),
      action: 'recovery_codes_renew',
      write: (transaction) => admins.replaceRecoveryHashes(recoveryHashes, transaction),
    });
    return recoveryCodes;
  }

  async disable(sessionId: SessionId, input: ConfirmOwnerInput): Promise<void> {
    await this.#assertReady(sessionId, { isOn: true });
    const { admins, ownerChange, events } = this.#dependencies;
    await ownerChange.apply({
      admin: await ownerChange.confirm(input),
      action: 'two_factor_disable',
      write: (transaction) => admins.setTwoFactor(null, transaction),
    });
    events.note('two_factor_off');
  }

  async #turnOn(
    sessionId: SessionId,
    password: string,
    checkCode: () => Promise<TurnedOn>,
  ): Promise<string[]> {
    await this.#assertReady(sessionId, { isOn: false });
    const { admins, ownerChange, deviceSessions } = this.#dependencies;
    const admin = await ownerChange.confirm({ password });
    const limit = ownerChange.codeLimit();
    const attemptsLeft = await limit.reserve();
    const created = await checkCode();
    if (!created) throw new AppError('TWO_FACTOR_INCORRECT', { attemptsLeft });

    await limit.succeed();
    await ownerChange.apply({
      admin,
      action: 'two_factor_enable',
      write: async (transaction) => {
        await admins.setTwoFactor(created.twoFactor, transaction);
        await deviceSessions.endOthers(sessionId, transaction);
      },
    });
    return created.recoveryCodes;
  }

  /** Báo sớm khi 2 lớp đang ở sai trạng thái, để không tốn một lượt thử mật khẩu. */
  async #assertReady(sessionId: SessionId, { isOn }: { isOn: boolean }): Promise<void> {
    const { ownerChange } = this.#dependencies;
    await ownerChange.assertSignedIn(sessionId);
    const isOnNow = (await ownerChange.find()).twoFactor !== null;
    if (isOnNow !== isOn)
      throw new AppError(isOnNow ? 'TWO_FACTOR_ALREADY_ON' : 'TWO_FACTOR_NOT_ON');
  }
}
