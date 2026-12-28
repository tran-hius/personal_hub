import type { AlertKind } from '@personal-hub/shared';
import { ALERT_RULES } from '../entities/security-alert.ts';
import type { SecurityAlertRepository } from '../interfaces/security-alert-repository.ts';
import type { Clock } from '../types/clock.ts';
import type { AlertNotifier } from './alert-notifier.service.ts';

const MERGE_MS = 60 * 60_000;
const NOTIFIED = new Set(['critical', 'high']);

type Dependencies = { alerts: SecurityAlertRepository; notifier: AlertNotifier; clock: Clock };

/** Biến một chuyện đã đủ ngưỡng thành thông báo, gộp vào thông báo đang có nếu được. */
export class AlertRecorder {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async record(kind: AlertKind, count: number): Promise<void> {
    const { alerts, notifier, clock } = this.#dependencies;
    const { severity, isSeparate } = ALERT_RULES[kind];
    const at = clock();
    const report = { kind, severity, count, at };
    const created = isSeparate
      ? await alerts.add(report)
      : await alerts.addOrMerge(report, new Date(at.getTime() - MERGE_MS));
    // Không đợi email, để dịch vụ email treo cũng không giữ các thông báo sau.
    if (created && NOTIFIED.has(severity)) void notifier.send(created);
  }
}
