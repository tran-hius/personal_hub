import type {
  ChangePasswordInput,
  ConfirmOwnerInput,
  EnableTwoFactorInput,
  TwoFactorSetup,
  TwoFactorStatus,
} from '@personal-hub/shared';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { AuthAttemptRepository } from '../interfaces/auth-attempt-repository.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { hashPassword } from '../utils/password-hash.ts';
import type { DeviceSessionService } from './device-session.service.ts';
import type { OwnerChangeService } from './owner-change.service.ts';
import type { TwoFactorService } from './two-factor.service.ts';

type Dependencies = {
  admins: AdminRepository;
  authAttempts: AuthAttemptRepository;
  ownerChange: OwnerChangeService;
  twoFactor: TwoFactorService;
  deviceSessions: DeviceSessionService;
  events: SecurityEvents;
  clock: Clock;
};

/** Đổi mật khẩu và bật tắt 2 lớp. Luôn phải nhập lại mật khẩu, và thêm mã nếu đang bật 2 lớp. */
export class AccountSecurityService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async status(): Promise<TwoFactorStatus> {
    const { twoFactor } = await this.#dependencies.ownerChange.find();
    return {
      enabledAt: twoFactor?.enabledAt.toISOString() ?? null,
      recoveryCodesLeft: twoFactor?.recoveryHashes.length ?? 0,
    };
  }

  async begin(sessionId: string | null): Promise<TwoFactorSetup> {
    await this.#assertReady(sessionId, { isOn: false });
    return this.#dependencies.twoFactor.begin();
  }

  /** Trả về các mã dự phòng. */
  async enable(sessionId: string | null, input: EnableTwoFactorInput): Promise<string[]> {
    await this.#assertReady(sessionId, { isOn: false });
    const { admins, ownerChange, twoFactor, deviceSessions } = this.#dependencies;
    const admin = await ownerChange.confirm(input);
    const limit = ownerChange.codeLimit();
    const attemptsLeft = await limit.reserve();
    const created = twoFactor.create(input.secret, input.code);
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

  /** Các mã dự phòng cũ hết dùng được. */
  async renewCodes(sessionId: string | null, input: ConfirmOwnerInput): Promise<string[]> {
    await this.#assertReady(sessionId, { isOn: true });
    const { admins, ownerChange, twoFactor } = this.#dependencies;
    const { recoveryCodes, recoveryHashes } = twoFactor.createCodes();
    await ownerChange.apply({
      admin: await ownerChange.confirm(input),
      action: 'recovery_codes_renew',
      write: (transaction) => admins.replaceRecoveryHashes(recoveryHashes, transaction),
    });
    return recoveryCodes;
  }

  async disable(sessionId: string | null, input: ConfirmOwnerInput): Promise<void> {
    await this.#assertReady(sessionId, { isOn: true });
    const { admins, ownerChange, events } = this.#dependencies;
    await ownerChange.apply({
      admin: await ownerChange.confirm(input),
      action: 'two_factor_disable',
      write: (transaction) => admins.setTwoFactor(null, transaction),
    });
    events.note('two_factor_off');
  }

  /** Mọi thiết bị khác phải đăng nhập lại bằng mật khẩu mới. */
  async changePassword(
    sessionId: string | null,
    { currentPassword, newPassword, code }: ChangePasswordInput,
  ): Promise<void> {
    const { admins, authAttempts, ownerChange, deviceSessions, events, clock } = this.#dependencies;
    await ownerChange.assertSignedIn(sessionId);
    const admin = await ownerChange.confirm({ password: currentPassword, code });
    const passwordHash = await hashPassword(newPassword);
    await ownerChange.apply({
      admin,
      action: 'password_change',
      write: async (transaction) => {
        await admins.updatePasswordHash(passwordHash, clock(), transaction);
        await deviceSessions.endOthers(sessionId, transaction);
        // Kẻ biết mật khẩu cũ có thể đã cố tình làm khóa phần đăng nhập của các máy lạ.
        await authAttempts.clearAll(transaction);
      },
    });
    events.note('password_changed');
  }

  /** Báo sớm khi 2 lớp đang ở sai trạng thái, để không tốn một lượt thử mật khẩu. */
  async #assertReady(sessionId: string | null, { isOn }: { isOn: boolean }): Promise<void> {
    const { ownerChange } = this.#dependencies;
    await ownerChange.assertSignedIn(sessionId);
    const isOnNow = (await ownerChange.find()).twoFactor !== null;
    if (isOnNow !== isOn)
      throw new AppError(isOnNow ? 'TWO_FACTOR_ALREADY_ON' : 'TWO_FACTOR_NOT_ON');
  }
}
