import type { AlertKind, AlertSeverity, SecurityCounts } from '@personal-hub/shared';

export type SecurityAlert = {
  kind: AlertKind;
  severity: AlertSeverity;
  /** Số lần chuyện này xảy ra trong thông báo. */
  count: number;
  firstAt: Date;
  lastAt: Date;
  readAt: Date | null;
};
export type SavedSecurityAlert = SecurityAlert & { id: string };

const MINUTE_MS = 60_000;

export type AlertRule = {
  severity: AlertSeverity;
  /** Đủ chừng này lần trong `windowMs` thì mới báo. */
  threshold: number;
  windowMs: number;
  /** Mỗi lần là một thông báo riêng, vì lần sau có thể là người khác. Chỉ dùng cho việc phải có mật khẩu mới gây ra được. */
  isSeparate?: true;
  /** Cộng vào con số 24 giờ qua ở trang Overview, kể cả khi chưa đủ ngưỡng. */
  countsAs?: keyof SecurityCounts;
};

const once = (severity: AlertSeverity): AlertRule => ({
  severity,
  threshold: 1,
  windowMs: 60 * MINUTE_MS,
});

/** Nơi duy nhất đặt ngưỡng, theo mục 5.1 của docs/SECURITY_PLAN.md. */
export const ALERT_RULES: Record<AlertKind, AlertRule> = {
  session_reuse: once('critical'),
  password_guessing: once('critical'),
  new_device: { ...once('high'), isSeparate: true },
  wrong_codes: once('critical'),
  password_changed: { ...once('high'), isSeparate: true },
  two_factor_off: { ...once('high'), isSeparate: true },
  failed_logins: {
    severity: 'high',
    threshold: 10,
    windowMs: 15 * MINUTE_MS,
    countsAs: 'failedLogins',
  },
  unknown_address: { severity: 'high', threshold: 20, windowMs: 10 * MINUTE_MS },
  blocked_calls: {
    severity: 'medium',
    threshold: 300,
    windowMs: 5 * MINUTE_MS,
    countsAs: 'blockedCalls',
  },
  ceiling_reached: once('medium'),
  admin_probing: { severity: 'medium', threshold: 50, windowMs: 10 * MINUTE_MS },
  server_errors: {
    severity: 'medium',
    threshold: 10,
    windowMs: 5 * MINUTE_MS,
    countsAs: 'serverErrors',
  },
  // Mỗi phút xem bộ nhớ một lần, nên đây là 5 phút trong vòng 10 phút.
  memory_high: { severity: 'medium', threshold: 5, windowMs: 10 * MINUTE_MS },
  cleanup_failed: once('low'),
  site_build_failed: once('low'),
  test: { ...once('low'), isSeparate: true },
};
