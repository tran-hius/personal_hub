import type { SecurityAlert, SecuritySummary, TestAlertResult } from '@personal-hub/shared';
import type { SavedSecurityAlert } from '../entities/security-alert.ts';
import type { Page, PageOf } from '../interfaces/paging.ts';
import type { SecurityAlertRepository } from '../interfaces/security-alert-repository.ts';
import type { SecurityCountRepository } from '../interfaces/security-count-repository.ts';
import type { Clock } from '../types/clock.ts';
import type { AlertNotifier } from './alert-notifier.service.ts';

const DAY_MS = 24 * 60 * 60_000;

type Dependencies = {
  alerts: SecurityAlertRepository;
  counts: SecurityCountRepository;
  notifier: AlertNotifier;
  clock: Clock;
};

const toView = ({ firstAt, lastAt, readAt, ...alert }: SavedSecurityAlert): SecurityAlert => ({
  ...alert,
  firstAt: firstAt.toISOString(),
  lastAt: lastAt.toISOString(),
  readAt: readAt?.toISOString() ?? null,
});

/** Những gì chủ trang xem và làm được với thông báo bảo mật. */
export class SecurityService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async summarize(address: string): Promise<SecuritySummary> {
    const { alerts, counts, clock } = this.#dependencies;
    const [unread, critical, last24h] = await Promise.all([
      alerts.countUnread(),
      alerts.latestUnreadCritical(),
      counts.sumSince(new Date(clock().getTime() - DAY_MS)),
    ]);
    return { address, unread, critical: critical && toView(critical), last24h };
  }

  async list(page: Page): Promise<PageOf<SecurityAlert>> {
    const { items, total } = await this.#dependencies.alerts.list(page);
    return { items: items.map(toView), total };
  }

  markRead(ids: string[]): Promise<void> {
    return this.#dependencies.alerts.markRead(ids, this.#dependencies.clock());
  }

  /** Đi đúng đường của thông báo thật, để biết chắc chuông và email còn chạy. */
  async sendTest(): Promise<TestAlertResult> {
    const { alerts, notifier, clock } = this.#dependencies;
    const alert = await alerts.add({ kind: 'test', severity: 'low', count: 1, at: clock() });
    return { email: await notifier.send(alert) };
  }
}
