import type { EmailCode, EmailCodeSlot } from '../entities/admin.ts';

/** Mã đăng nhập đang chờ dùng, đã gửi qua email. */
export interface EmailCodeRepository {
  /** Thay mã đang chờ ở cùng chỗ, nếu có. */
  save(slot: EmailCodeSlot, code: EmailCode): Promise<void>;
  /** Dùng mã rồi bỏ nó đi. `false` nếu sai hoặc hết hạn. Là một lệnh nguyên tử. */
  use(slot: EmailCodeSlot, hash: string, now: Date): Promise<boolean>;
}
