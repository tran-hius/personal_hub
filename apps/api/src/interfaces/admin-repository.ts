import type { Admin } from '../entities/admin.ts';
import type { Transaction } from './transaction-runner.ts';

export interface AdminRepository {
  find(): Promise<Admin | null>;
  /** Ném lỗi khi đã có tài khoản. */
  insert(admin: Admin, transaction: Transaction): Promise<void>;
  /**
   * Trả `false` nếu mật khẩu đã đổi. Luôn ghi vào tài khoản khi trả `true`, để đăng nhập
   * và đặt lại mật khẩu cùng lúc bị coi là xung đột, một bên phải chạy lại.
   */
  confirmPasswordHash(passwordHash: string, transaction: Transaction): Promise<boolean>;
  updatePasswordHash(
    passwordHash: string,
    updatedAt: Date,
    transaction: Transaction,
  ): Promise<void>;
}
