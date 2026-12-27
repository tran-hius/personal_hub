import type { Media } from '../entities/media.ts';
import type { Transaction } from './transaction-runner.ts';

export type MediaFile = { url: string; width: number; height: number };

export type StaleLimits = { pendingBefore: Date; linkedBefore: Date };

export interface MediaRepository {
  insert(media: Media): Promise<void>;
  /** Thứ tự kết quả không theo thứ tự của `ids`. Mã không có thì bỏ qua. */
  findMany(ids: string[], transaction?: Transaction): Promise<Media[]>;
  /** Ghi nhận ảnh đã tải xong. Không làm gì khi ảnh không còn ở trạng thái `pending`. */
  activate(id: string, file: MediaFile, now: Date): Promise<void>;
  /** Luôn ghi vào từng ảnh, để gắn ảnh và đánh dấu xóa cùng lúc bị coi là xung đột. */
  touch(ids: string[], now: Date, transaction: Transaction): Promise<void>;
  markDeleting(ids: string[], transaction: Transaction): Promise<void>;
  /** Ảnh `pending` tạo trước `pendingBefore`, và ảnh `active` có `lastLinkedAt` trước `linkedBefore`. */
  listStaleIds(limits: StaleLimits, transaction: Transaction): Promise<string[]>;
  listDeleting(limit: number): Promise<Media[]>;
  delete(id: string): Promise<void>;
}
