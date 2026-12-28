import type { AlertKind, SecurityCounts } from '@personal-hub/shared';
import type { SavedSecurityAlert } from '../../src/entities/security-alert.ts';
import type { SecurityEvents } from '../../src/interfaces/security-events.ts';
import type {
  AlertReport,
  SecurityAlertRepository,
} from '../../src/interfaces/security-alert-repository.ts';
import type { SecurityCountRepository } from '../../src/interfaces/security-count-repository.ts';
import type { AlertMessage, AlertSender } from '../../src/interfaces/alert-sender.ts';
import type { Page } from '../../src/interfaces/paging.ts';
import { createId } from '../../src/utils/create-id.ts';
import { pageOf } from './in-memory-articles.ts';

const HOUR_MS = 60 * 60_000;

/** Chỉ nhớ những gì được báo. */
export class RecordedEvents implements SecurityEvents {
  readonly kinds: AlertKind[] = [];
  note = (kind: AlertKind) => void this.kinds.push(kind);
}

/** Dịch vụ email giả. */
export class FakeAlertSender implements AlertSender {
  readonly attempts: AlertMessage[] = [];
  /** Số lần gửi hỏng tiếp theo. */
  failures = 0;

  send = (message: AlertMessage) => {
    this.attempts.push(message);
    if (this.failures === 0) return Promise.resolve();
    this.failures--;
    return Promise.reject(new Error('dịch vụ email hỏng'));
  };
}

export class InMemorySecurityAlertRepository implements SecurityAlertRepository {
  /** Mới trước. */
  alerts: SavedSecurityAlert[] = [];

  add = ({ at, ...report }: AlertReport) => {
    const alert = { ...report, id: createId(at), firstAt: at, lastAt: at, readAt: null };
    this.alerts = [alert, ...this.alerts];
    return Promise.resolve(alert);
  };

  addOrMerge = (report: AlertReport, since: Date) => {
    const same = this.alerts.find(
      ({ kind, firstAt, readAt }) => kind === report.kind && firstAt > since && !readAt,
    );
    if (!same) return this.add(report);
    this.#update([same.id], ({ count }) => ({ count: count + report.count, lastAt: report.at }));
    return Promise.resolve(null);
  };

  list = (page: Page) => Promise.resolve(pageOf(this.alerts, page));

  countUnread = () => Promise.resolve(this.alerts.filter(({ readAt }) => !readAt).length);

  latestUnreadCritical = () =>
    Promise.resolve(
      this.alerts.find(({ severity, readAt }) => severity === 'critical' && !readAt) ?? null,
    );

  markRead = (ids: string[], readAt: Date) => {
    this.#update(ids, (alert) => ({ readAt: alert.readAt ?? readAt }));
    return Promise.resolve();
  };

  #update(ids: string[], change: (alert: SavedSecurityAlert) => Partial<SavedSecurityAlert>) {
    this.alerts = this.alerts.map((alert) =>
      ids.includes(alert.id) ? { ...alert, ...change(alert) } : alert,
    );
  }
}

export class InMemorySecurityCountRepository implements SecurityCountRepository {
  #saved: { hour: number; counts: SecurityCounts }[] = [];

  add = (at: Date, counts: SecurityCounts) => {
    this.#saved.push({ hour: at.getTime() - (at.getTime() % HOUR_MS), counts });
    return Promise.resolve();
  };

  sumSince = (since: Date) => {
    const recent = this.#saved.filter(({ hour }) => hour + HOUR_MS > since.getTime());
    const sum = (key: keyof SecurityCounts) =>
      recent.reduce((total, { counts }) => total + counts[key], 0);
    return Promise.resolve({
      failedLogins: sum('failedLogins'),
      blockedCalls: sum('blockedCalls'),
      serverErrors: sum('serverErrors'),
    });
  };
}
