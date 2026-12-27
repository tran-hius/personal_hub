import type { AuditLog } from '@personal-hub/shared';
import type { AuditEntry } from '../entities/audit-entry.ts';
import type { AuditLogRepository } from '../interfaces/audit-log-repository.ts';
import type { Page, PageOf } from '../interfaces/paging.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { FixedWindowCounter } from '../utils/fixed-window-counter.ts';

const HOUR_MS = 60 * 60_000;
/** Người lạ đăng nhập sai từ nhiều mạng có thể làm đầy database 512 MB, nên chỉ ghi chừng này (OQ-12). */
const MAX_FAILED_LOGINS_PER_HOUR = 20;

export type AuditEvent = Pick<AuditEntry, 'action' | 'actor' | 'result'> & {
  target?: AuditEntry['target'];
};

export class AuditService {
  readonly #auditLogs: AuditLogRepository;
  readonly #clock: Clock;
  readonly #failedLogins = new FixedWindowCounter(HOUR_MS);

  constructor(auditLogs: AuditLogRepository, clock: Clock) {
    this.#auditLogs = auditLogs;
    this.#clock = clock;
  }

  async list(page: Page): Promise<PageOf<AuditLog>> {
    const { items, total } = await this.#auditLogs.list(page);
    return { items: items.map((entry) => ({ ...entry, at: entry.at.toISOString() })), total };
  }

  /** Truyền transaction khi nhật ký phải đi cùng thay đổi: thay đổi bị hủy thì nhật ký cũng mất. */
  record({ target = null, ...event }: AuditEvent, transaction?: Transaction): Promise<void> {
    return this.#auditLogs.insert({ ...event, target, at: this.#clock() }, transaction);
  }

  async recordFailedLogin(): Promise<void> {
    const { count } = this.#failedLogins.hit('login', this.#clock());
    if (count > MAX_FAILED_LOGINS_PER_HOUR) return;
    await this.record({ action: 'login', actor: 'unknown', result: 'failure' });
  }

  /** Token đã thay từ lâu xuất hiện lại. Luôn ghi, vì chỉ người từng có token thật mới gây ra được. */
  recordSessionReuse(): Promise<void> {
    return this.record({ action: 'session_reuse', actor: 'unknown', result: 'failure' });
  }
}
