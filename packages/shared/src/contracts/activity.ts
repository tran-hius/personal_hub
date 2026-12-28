import { z } from 'zod';
import { idSchema, pagingFields, timestampSchema } from './primitives.ts';

export const auditActionSchema = z.enum([
  'account_create',
  'login',
  /** Đúng mật khẩu từ máy lạ nhưng chưa qua được mã của lớp thứ hai. */
  'second_step_failed',
  'logout',
  'password_reset',
  'password_change',
  'two_factor_enable',
  'two_factor_disable',
  'recovery_codes_renew',
  'session_reuse',
  'session_revoke',
  'article_publish',
  'article_unpublish',
  'article_trash',
  'article_restore',
  'article_purge',
  'topic_delete',
  'series_delete',
]);

export const listAuditLogsQuerySchema = z.strictObject(pagingFields);

/** `actor` là `unknown` khi người đó chưa chứng minh được mình là chủ trang. */
export const auditLogSchema = z.strictObject({
  id: idSchema,
  action: auditActionSchema,
  actor: z.enum(['owner', 'system', 'unknown']),
  result: z.enum(['success', 'failure']),
  target: z.strictObject({ id: idSchema, title: z.string() }).nullable(),
  at: timestampSchema,
});

/** Một lần đăng nhập còn hiệu lực trên một thiết bị. */
export const deviceSessionSchema = z.strictObject({
  id: z.uuid(),
  /** Tên dễ đọc như `Chrome trên Windows`. `null` với phiên mở trước khi có tính năng này. */
  device: z.string().nullable(),
  startedAt: timestampSchema.nullable(),
  lastUsedAt: timestampSchema,
  isCurrent: z.boolean(),
});

export type AuditAction = z.infer<typeof auditActionSchema>;
export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuerySchema>;
export type AuditLog = z.infer<typeof auditLogSchema>;
export type DeviceSession = z.infer<typeof deviceSessionSchema>;
