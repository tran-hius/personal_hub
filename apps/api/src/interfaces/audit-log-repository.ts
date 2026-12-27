import type { AuditEntry, SavedAuditEntry } from '../entities/audit-entry.ts';
import type { Page, PageOf } from './paging.ts';
import type { Transaction } from './transaction-runner.ts';

export interface AuditLogRepository {
  insert(entry: AuditEntry, transaction?: Transaction): Promise<void>;
  /** Mới nhất trước. */
  list(page: Page): Promise<PageOf<SavedAuditEntry>>;
}
