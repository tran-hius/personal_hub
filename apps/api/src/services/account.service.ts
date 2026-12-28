import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { AuthAttemptRepository } from '../interfaces/auth-attempt-repository.ts';
import type { KnownDeviceRepository } from '../interfaces/known-device-repository.ts';
import type { RefreshTokenRepository } from '../interfaces/refresh-token-repository.ts';
import type { TransactionRunner } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { hashPassword } from '../utils/password-hash.ts';
import type { AuditService } from './audit.service.ts';

type Dependencies = {
  admins: AdminRepository;
  authAttempts: AuthAttemptRepository;
  knownDevices: KnownDeviceRepository;
  refreshTokens: RefreshTokenRepository;
  transactions: TransactionRunner;
  audit: AuditService;
  clock: Clock;
};

/** Quản lý tài khoản duy nhất. Chỉ được gọi từ dòng lệnh, không có API nào dẫn tới đây. */
export class AccountService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async exists(): Promise<boolean> {
    return (await this.#dependencies.admins.find()) !== null;
  }

  /** Trả `false` khi đã có tài khoản. */
  async create({ username, password }: { username: string; password: string }): Promise<boolean> {
    if (await this.exists()) return false;
    const { admins, transactions, audit, clock } = this.#dependencies;
    const passwordHash = await hashPassword(password);
    const now = clock();
    try {
      await transactions.run(async (transaction) => {
        await admins.insert(
          { username, passwordHash, createdAt: now, updatedAt: now, twoFactor: null },
          transaction,
        );
        await audit.record(
          { action: 'account_create', actor: 'owner', result: 'success' },
          transaction,
        );
      });
      return true;
    } catch (error) {
      // Lệnh khác vừa tạo xong trong lúc này: database đã từ chối tài khoản thứ hai.
      if (await this.exists()) return false;
      throw error;
    }
  }

  /** Dùng khi mất cả điện thoại lẫn mã dự phòng. Trả `false` khi 2 lớp vốn đang tắt. */
  async turnOffTwoFactor(): Promise<boolean> {
    const { admins, authAttempts, transactions, audit } = this.#dependencies;
    if (!(await admins.find())?.twoFactor) return false;
    await transactions.run(async (transaction) => {
      await admins.setTwoFactor(null, transaction);
      await authAttempts.clearAll(transaction);
      await audit.record(
        { action: 'two_factor_disable', actor: 'owner', result: 'success' },
        transaction,
      );
    });
    return true;
  }

  /** Đổi mật khẩu, hủy mọi phiên, quên thiết bị quen và mở khóa đăng nhập. Trả `false` khi chưa có tài khoản. */
  async resetPassword(password: string): Promise<boolean> {
    if (!(await this.exists())) return false;
    const { admins, authAttempts, knownDevices, refreshTokens, transactions, audit, clock } =
      this.#dependencies;
    const passwordHash = await hashPassword(password);
    const now = clock();
    await transactions.run(async (transaction) => {
      await admins.updatePasswordHash(passwordHash, now, transaction);
      await refreshTokens.revokeAll(now, transaction);
      await knownDevices.clear(transaction);
      await authAttempts.clearAll(transaction);
      await audit.record(
        { action: 'password_reset', actor: 'owner', result: 'success' },
        transaction,
      );
    });
    return true;
  }
}
