import type { AuditAction, AuditLog } from '@personal-hub/shared';

const DONE: Record<AuditAction, string> = {
  account_create: 'Created the owner account',
  login: 'Signed in',
  second_step_failed: 'Right password on a new device, but no valid code yet',
  logout: 'Signed out',
  password_reset: 'Reset the password',
  password_change: 'Changed the password',
  two_factor_enable: 'Turned on two-step sign-in',
  two_factor_disable: 'Turned off two-step sign-in',
  recovery_codes_renew: 'Made new recovery codes',
  session_reuse: 'An old session was reused',
  session_revoke: 'Signed out another device',
  article_publish: 'Published',
  article_unpublish: 'Unpublished',
  article_trash: 'Trashed',
  article_restore: 'Restored',
  article_purge: 'Permanently deleted',
  topic_delete: 'Deleted topic',
  series_delete: 'Deleted series',
};

/** Câu mô tả đã nói rõ là có chuyện, không cần thêm chữ "failed". */
const SELF_EXPLAINING = new Set<AuditAction>(['session_reuse', 'second_step_failed']);

/** `Published "Gradient descent"`. */
export function describeActivity({ action, actor, result, target }: AuditLog): string {
  if (action === 'login' && result === 'failure') return 'Someone entered a wrong sign-in password';
  const name = target?.title ? ` "${target.title}"` : '';
  const by = actor === 'system' ? ', expired in trash' : '';
  const outcome = result === 'failure' && !SELF_EXPLAINING.has(action) ? ', failed' : '';
  return `${DONE[action]}${name}${by}${outcome}`;
}

/** Những dòng nên để ý vì có thể là người lạ. */
export const isSuspicious = ({ actor }: AuditLog): boolean => actor === 'unknown';
