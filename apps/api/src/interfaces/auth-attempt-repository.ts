export type AttemptPolicy = { limit: number; windowMs: number };

export type AttemptReservation =
  { allowed: true; attemptsLeft: number } | { allowed: false; retryAt: Date };

export interface AuthAttemptRepository {
  /**
   * Trừ trước một lượt thử trong đúng một thao tác nguyên tử, để gửi nhiều yêu cầu cùng lúc
   * không vượt được giới hạn. Đủ `windowMs` từ lượt được phép gần nhất thì đếm lại từ đầu.
   */
  reserve(key: string, now: Date, policy: AttemptPolicy): Promise<AttemptReservation>;
  clear(key: string): Promise<void>;
}
