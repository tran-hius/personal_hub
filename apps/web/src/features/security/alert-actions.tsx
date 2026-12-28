import type { AlertKind } from '@personal-hub/shared';
import { Link } from 'react-router';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { messageOf } from '../../services/api-error.ts';
import { useRevokeSessions } from '../activity/use-sessions.ts';

const LINK = 'text-link hover:underline';

/** Có thể đang có người khác trong tài khoản: đuổi họ ra, rồi đổi mật khẩu. */
function LockDown() {
  const { mutate, isPending, isSuccess, error } = useRevokeSessions();
  return (
    <>
      {isSuccess ? (
        <Notice>Other devices are signed out.</Notice>
      ) : (
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => {
            mutate(null);
          }}
        >
          Sign out other devices
        </Button>
      )}
      <a href="#change-password" className={LINK}>
        Change password
      </a>
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
    </>
  );
}

const PAGES: Partial<Record<AlertKind, { to: string; label: string }>> = {
  site_build_failed: { to: '/admin', label: 'Open Overview' },
  cleanup_failed: { to: '/admin/trash', label: 'Open Trash' },
};
const INTRUSIONS = new Set<AlertKind>([
  'session_reuse',
  'new_device',
  'wrong_codes',
  'password_changed',
  'two_factor_off',
]);

/** Việc làm được ngay với một cảnh báo. Loại nào không cần làm gì thì không hiện gì. */
export function AlertActions({ kind }: { kind: AlertKind }) {
  const page = PAGES[kind];
  if (!page && !INTRUSIONS.has(kind)) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-4">
      {page ? (
        <Link to={page.to} className={LINK}>
          {page.label}
        </Link>
      ) : (
        <LockDown />
      )}
    </div>
  );
}
