import type { AuditAction } from '@personal-hub/shared';

export type { AuditAction };

/** `target` là bài viết hoặc chủ đề liên quan, nếu có. Không bao giờ ghi nội dung, mật khẩu hay token. */
export type AuditEntry = {
  action: AuditAction;
  /** `unknown` là người chưa chứng minh được mình là chủ trang, ví dụ khi đăng nhập sai. */
  actor: 'owner' | 'system' | 'unknown';
  result: 'success' | 'failure';
  target: { id: string; title: string } | null;
  at: Date;
};

export type SavedAuditEntry = AuditEntry & { id: string };
