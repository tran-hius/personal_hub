import type { AuditAction, AuditLog } from '@personal-hub/shared';

const DONE: Record<AuditAction, string> = {
  account_create: 'Created the owner account',
  login: 'Signed in',
  logout: 'Signed out',
  password_reset: 'Reset the password',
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

/** `Published "Gradient descent"`. */
export function describeActivity({ action, actor, result, target }: AuditLog): string {
  if (action === 'login' && result === 'failure') return 'Someone entered a wrong sign-in password';
  const name = target?.title ? ` "${target.title}"` : '';
  const by = actor === 'system' ? ', expired in trash' : '';
  const outcome = result === 'failure' && action !== 'session_reuse' ? ', failed' : '';
  return `${DONE[action]}${name}${by}${outcome}`;
}

/** Những dòng nên để ý vì có thể là người lạ. */
export const isSuspicious = ({ actor }: AuditLog): boolean => actor === 'unknown';
