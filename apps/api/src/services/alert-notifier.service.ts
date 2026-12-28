import { ALERT_TEXTS, SITE_NAME, type TestAlertResult } from '@personal-hub/shared';
import { ALERT_RULES, type SecurityAlert } from '../entities/security-alert.ts';
import type { AlertMessage, AlertSender } from '../interfaces/alert-sender.ts';
import type { Logger } from '../interfaces/logger.ts';
import type { Clock } from '../types/clock.ts';
import { FixedWindowCounter } from '../utils/fixed-window-counter.ts';

const DAY_MS = 24 * 60 * 60_000;
/** Đếm riêng từng loại, để kẻ gây ồn ở loại này không làm mất email của loại khác. */
const MAX_PER_DAY = 3;
/** Loại mà mỗi lần là một chuyện riêng thì được nhiều hơn. */
const MAX_SEPARATE_PER_DAY = 10;

type Dependencies = {
  /** `null` là chưa cài email. Thông báo trong trang quản trị vẫn có. */
  sender: AlertSender | null;
  siteUrl: string;
  clock: Clock;
  logger: Logger;
};

const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** Gửi thông báo ra email. Không bao giờ ném lỗi. */
export class AlertNotifier {
  readonly #dependencies: Dependencies;
  readonly #sent = new FixedWindowCounter(DAY_MS);

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async send(alert: SecurityAlert): Promise<TestAlertResult['email']> {
    const { sender, clock, logger } = this.#dependencies;
    if (!sender) return 'off';
    const max = ALERT_RULES[alert.kind].isSeparate ? MAX_SEPARATE_PER_DAY : MAX_PER_DAY;
    if (this.#sent.hit(alert.kind, clock()).count > max) {
      logger.warn({ kind: alert.kind }, 'đã đủ số email báo động loại này trong ngày');
      return 'limited';
    }
    const message = this.#messageFor(alert);
    // Thử lại một lần, vì mạng chập chờn đúng lúc có chuyện là dễ gặp.
    const attempt = () => sender.send(message);
    try {
      await attempt().catch(attempt);
      return 'sent';
    } catch (error) {
      logger.warn({ kind: alert.kind, err: error }, 'không gửi được email báo động');
      return 'failed';
    }
  }

  #messageFor({ kind, severity, count, firstAt }: SecurityAlert): AlertMessage {
    const { title, advice } = ALERT_TEXTS[kind];
    const lines = [
      title,
      `Level: ${severity}. Times: ${count}. Started: ${time.format(firstAt)} (Vietnam time).`,
      advice,
      `Details: ${this.#dependencies.siteUrl}/admin/security`,
    ];
    return { subject: `[${SITE_NAME}] ${title}`, text: lines.join('\n\n') };
  }
}
