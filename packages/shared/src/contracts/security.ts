import { z } from 'zod';
import {
  countSchema,
  idSchema,
  pagingFields,
  positiveIntSchema,
  timestampSchema,
} from './primitives.ts';

/** Những chuyện bất thường mà máy chủ tự nhận ra. Ngưỡng nằm ở `alert-rules.ts` của API. */
export const alertKindSchema = z.enum([
  'session_reuse',
  'password_guessing',
  'new_device',
  'wrong_codes',
  'password_changed',
  'two_factor_off',
  'failed_logins',
  'unknown_address',
  'blocked_calls',
  'ceiling_reached',
  'admin_probing',
  'server_errors',
  'memory_high',
  'cleanup_failed',
  'site_build_failed',
  'test',
]);
export const alertSeveritySchema = z.enum(['critical', 'high', 'medium', 'low']);

/** Không bao giờ có địa chỉ mạng, mật khẩu hay khóa, chỉ có số lần. */
export const securityAlertSchema = z.strictObject({
  id: idSchema,
  kind: alertKindSchema,
  severity: alertSeveritySchema,
  count: positiveIntSchema,
  firstAt: timestampSchema,
  lastAt: timestampSchema,
  readAt: timestampSchema.nullable(),
});

export const securityCountsSchema = z.strictObject({
  failedLogins: countSchema,
  blockedCalls: countSchema,
  serverErrors: countSchema,
});

export const securitySummarySchema = z.strictObject({
  /** Địa chỉ của chính người đang xem, theo máy chủ. `unknown` là máy chủ không đọc được. */
  address: z.string(),
  unread: countSchema,
  /** Thông báo mức Critical chưa đọc, mới nhất. */
  critical: securityAlertSchema.nullable(),
  last24h: securityCountsSchema,
});

export const listAlertsQuerySchema = z.strictObject(pagingFields);

/** Chỉ nhận đúng những thông báo đã hiện ra, để một thông báo vừa tới không bị đánh dấu nhầm là đã đọc. */
export const markAlertsReadSchema = z.strictObject({ ids: z.array(idSchema).min(1).max(100) });

/** `off` là chưa cài email, `limited` là đã đủ số email trong ngày. */
export const testAlertResultSchema = z.strictObject({
  email: z.enum(['sent', 'off', 'failed', 'limited']),
});

export type AlertKind = z.infer<typeof alertKindSchema>;
export type AlertSeverity = z.infer<typeof alertSeveritySchema>;
export type SecurityAlert = z.infer<typeof securityAlertSchema>;
export type SecurityCounts = z.infer<typeof securityCountsSchema>;
export type SecuritySummary = z.infer<typeof securitySummarySchema>;
export type ListAlertsQuery = z.infer<typeof listAlertsQuerySchema>;
export type MarkAlertsReadInput = z.infer<typeof markAlertsReadSchema>;
export type TestAlertResult = z.infer<typeof testAlertResultSchema>;
