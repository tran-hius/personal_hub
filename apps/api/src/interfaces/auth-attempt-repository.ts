import type { Transaction } from './transaction-runner.ts';

export type AttemptPolicy = {
  limit: number;
  /** Chừng này thời gian không thử lần nào thì đếm lại từ đầu. */
  windowMs: number;
  /** Thời gian khóa của lần hết lượt thứ nhất, thứ hai... Quá số bậc thì giữ bậc cuối. */
  blockMs: readonly [number, ...number[]];
};

export type AttemptReservation =
  { allowed: true; attemptsLeft: number } | { allowed: false; retryAt: Date };

export interface AuthAttemptRepository {
  /**
   * Trừ trước một lượt thử trong đúng một thao tác nguyên tử, để gửi nhiều yêu cầu cùng lúc
   * không vượt được giới hạn. Hết lượt lần nữa trong vòng 24 giờ sau lần khóa trước thì khóa lâu hơn.
   */
  reserve(key: string, now: Date, policy: AttemptPolicy): Promise<AttemptReservation>;
  /** Lúc hết bị khóa, hoặc `null` nếu còn lượt. Không trừ lượt nào. */
  blockedUntil(key: string, now: Date, limit: number): Promise<Date | null>;
  clear(key: string): Promise<void>;
  /** Mở khóa cho mọi người, dùng khi chủ trang đặt lại mật khẩu. */
  clearAll(transaction: Transaction): Promise<void>;
}

/** Hết khóa rồi mà không tái phạm trong chừng này thì quên các lần khóa cũ. */
export const STRIKE_MEMORY_MS = 24 * 60 * 60_000;
