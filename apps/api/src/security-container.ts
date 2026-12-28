import type { AlertSender } from './interfaces/alert-sender.ts';
import type { Logger } from './interfaces/logger.ts';
import type { Repositories } from './interfaces/repositories.ts';
import { AlertNotifier } from './services/alert-notifier.service.ts';
import { AlertRecorder } from './services/alert-recorder.service.ts';
import { SecurityMonitor } from './services/security-monitor.service.ts';
import { SecurityService } from './services/security.service.ts';
import type { Clock } from './types/clock.ts';

export type SecurityOptions = {
  repositories: Pick<Repositories, 'securityAlerts' | 'securityCounts'>;
  clock: Clock;
  logger: Logger;
  /** Email báo động. `sender` là `null` khi chưa cài. */
  alerting: { sender: AlertSender | null; siteUrl: string };
};

/** Phần giám sát. Tạo trước mọi phần khác, vì các phần đó báo chuyện bất thường vào đây. */
export function createSecurityServices({
  repositories: { securityAlerts: alerts, securityCounts: counts },
  clock,
  logger,
  alerting,
}: SecurityOptions) {
  const notifier = new AlertNotifier({ ...alerting, clock, logger });
  const recorder = new AlertRecorder({ alerts, notifier, clock });
  return {
    monitor: new SecurityMonitor({ recorder, counts, clock, logger }),
    security: new SecurityService({ alerts, counts, notifier, clock }),
  };
}
