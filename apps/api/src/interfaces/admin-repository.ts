import type { Admin, SignInRules, TwoFactor } from '../entities/admin.ts';
import type { Transaction } from './transaction-runner.ts';

export interface AdminRepository {
  find(): Promise<Admin | null>;
  /** Ném lỗi khi đã có tài khoản. */
  insert(admin: Admin, transaction: Transaction): Promise<void>;
  /**
   * Trả `false` nếu mật khẩu hoặc khóa 2 lớp đã khác với lúc đọc. Luôn ghi vào tài khoản khi trả `true`, để
   * đăng nhập và đổi cách đăng nhập cùng lúc bị coi là xung đột, một bên phải chạy lại.
   */
  confirmUnchanged(rules: SignInRules, transaction: Transaction): Promise<boolean>;
  setTwoFactor(twoFactor: TwoFactor | null, transaction: Transaction): Promise<void>;
  replaceRecoveryHashes(hashes: string[], transaction: Transaction): Promise<void>;
  /** Dùng mã của một khoảng 30 giây. `false` nếu khoảng này đã qua hoặc đã dùng. Là một lệnh nguyên tử. */
  useStep(step: number): Promise<boolean>;
  /** Dùng một mã dự phòng rồi bỏ nó đi. `false` nếu không có mã này. Là một lệnh nguyên tử. */
  useRecoveryHash(hash: string): Promise<boolean>;
  updatePasswordHash(
    passwordHash: string,
    updatedAt: Date,
    transaction: Transaction,
  ): Promise<void>;
}
