import type { AlertKind, SecurityCounts } from '@personal-hub/shared';

/** Những gì đang giữ trong bộ nhớ, chưa ghi vào database. Nhiều nhất là mỗi loại một con số. */
export class EventBatch {
  readonly reports = new Map<AlertKind, number>();
  readonly counts: SecurityCounts = { failedLogins: 0, blockedCalls: 0, serverErrors: 0 };

  report(kind: AlertKind, times: number): void {
    this.reports.set(kind, (this.reports.get(kind) ?? 0) + times);
  }

  count({ failedLogins, blockedCalls, serverErrors }: SecurityCounts): void {
    this.counts.failedLogins += failedLogins;
    this.counts.blockedCalls += blockedCalls;
    this.counts.serverErrors += serverErrors;
  }
}
