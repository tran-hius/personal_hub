import type { SecurityCounts } from '@personal-hub/shared';

/** Số đếm theo từng giờ, để API ngủ dậy vẫn còn. */
export interface SecurityCountRepository {
  add(at: Date, counts: SecurityCounts): Promise<void>;
  /** Cộng mọi giờ kết thúc sau `since`. */
  sumSince(since: Date): Promise<SecurityCounts>;
}
