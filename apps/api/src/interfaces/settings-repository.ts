import type { SiteSettings } from '../entities/site-settings.ts';
import type { Transaction } from './transaction-runner.ts';

export type SettingsEdit = Partial<
  Omit<SiteSettings, 'version' | 'contentVersion' | 'buildRequestedAt' | 'buildError' | 'updatedAt'>
>;
export type BuildRequest = Pick<SiteSettings, 'buildRequestedAt' | 'buildError'>;

/** Chỉ có một bản thiết lập. Phải gọi `initialize` một lần trước khi dùng các hàm khác. */
export interface SettingsRepository {
  /**
   * Tạo bản mặc định khi chưa có, và bổ sung `ADDED_FIELDS` cho bản tạo trước khi có các trường đó.
   * Lời mở đầu có sẵn của bản cũ mà chủ trang chưa sửa thì đổi sang bản mới.
   */
  initialize(now: Date): Promise<void>;
  find(transaction?: Transaction): Promise<SiteSettings>;
  /** Lưu và tăng `version`. */
  update(edit: SettingsEdit, now: Date, transaction: Transaction): Promise<void>;
  /** Tăng `contentVersion` và xóa kết quả của lần yêu cầu tạo lại trang trước đó. */
  bumpContentVersion(transaction: Transaction): Promise<void>;
  recordBuildRequest(request: BuildRequest): Promise<void>;
}
