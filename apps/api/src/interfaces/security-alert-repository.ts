import type { SavedSecurityAlert, SecurityAlert } from '../entities/security-alert.ts';
import type { Page, PageOf } from './paging.ts';

export type AlertReport = Pick<SecurityAlert, 'kind' | 'severity' | 'count'> & { at: Date };

export interface SecurityAlertRepository {
  /** Luôn tạo thông báo mới. */
  add(report: AlertReport): Promise<SavedSecurityAlert>;
  /** Có thông báo cùng loại chưa đọc, bắt đầu sau `since`, thì cộng vào đó và trả về `null`, không thì tạo mới. */
  addOrMerge(report: AlertReport, since: Date): Promise<SavedSecurityAlert | null>;
  /** Mới bắt đầu trước. */
  list(page: Page): Promise<PageOf<SavedSecurityAlert>>;
  countUnread(): Promise<number>;
  latestUnreadCritical(): Promise<SavedSecurityAlert | null>;
  markRead(ids: string[], readAt: Date): Promise<void>;
}
