import type { AuditAction } from '@personal-hub/shared';
import type { Admin } from '../entities/admin.ts';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { Transaction, TransactionRunner } from '../interfaces/transaction-runner.ts';
import { AppError } from '../utils/app-error.ts';
import type { AuditService } from './audit.service.ts';
import type { DeviceSessionService } from './device-session.service.ts';
import { OWNER_LANE, type EmailCodeService } from './email-code.service.ts';
import type { PasswordCheckService } from './password-check.service.ts';
import type { AttemptLimit, PasswordGuard } from './password-guard.service.ts';
import type { TwoFactorService } from './two-factor.service.ts';

type Dependencies = {
  admins: AdminRepository;
  passwordCheck: PasswordCheckService;
  passwordGuard: PasswordGuard;
  twoFactor: TwoFactorService;
  emailCodes: EmailCodeService;
  deviceSessions: DeviceSessionService;
  transactions: TransactionRunner;
  audit: AuditService;
};
type Proof = { password: string; code?: string | undefined };
type Change = {
  admin: Admin;
  action: AuditAction;
  write: (transaction: Transaction) => Promise<void>;
};

/** Ba bước chung của mọi việc làm thay đổi cách đăng nhập: còn phiên, đúng chủ trang, rồi mới ghi. */
export class OwnerChangeService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async find(): Promise<Admin> {
    const admin = await this.#dependencies.admins.find();
    if (!admin) throw new AppError('UNAUTHENTICATED');
    return admin;
  }

  /** Thiết bị vừa bị đăng xuất từ xa vẫn giữ access token tới 15 phút, nên phải hỏi lại phiên còn sống không. */
  async assertSignedIn(sessionId: string | null): Promise<void> {
    const { deviceSessions } = this.#dependencies;
    if (!(await deviceSessions.isActive(deviceSessions.identify(sessionId))))
      throw new AppError('UNAUTHENTICATED');
  }

  /** Mật khẩu, và mã nếu đang bật 2 lớp. */
  async confirm({ password, code }: Proof): Promise<Admin> {
    const { passwordCheck, passwordGuard, twoFactor } = this.#dependencies;
    const limit = passwordGuard.forOwner('account');
    const result = await passwordCheck.check({ limit, password });
    if (!result.admin)
      throw new AppError('PASSWORD_INCORRECT', { attemptsLeft: result.attemptsLeft });
    await twoFactor.verify(result.admin, { code, limit: this.codeLimit(), slot: 'known' });
    return result.admin;
  }

  /** Gửi mã vào email để dùng ở bước xác nhận, hoặc để bật 2 lớp bằng email. */
  async sendCode(sessionId: string | null): Promise<void> {
    await this.assertSignedIn(sessionId);
    await this.#dependencies.emailCodes.send(OWNER_LANE);
  }

  codeLimit(): AttemptLimit {
    return this.#dependencies.passwordGuard.forOwner('account-code');
  }

  /** Mật khẩu hoặc 2 lớp vừa bị đổi ở nơi khác thì hủy hết, vì người đang làm có thể không còn là chủ trang. */
  async apply({ admin, action, write }: Change): Promise<void> {
    const { admins, transactions, audit } = this.#dependencies;
    await transactions.run(async (transaction) => {
      if (!(await admins.confirmUnchanged(admin, transaction)))
        throw new AppError('UNAUTHENTICATED');
      await write(transaction);
      await audit.record({ action, actor: 'owner', result: 'success' }, transaction);
    });
  }
}
