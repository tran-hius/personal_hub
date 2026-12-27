import type { DeviceSession } from '@personal-hub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDateTime } from '../../components/format-date.ts';
import { Notice } from '../../components/notice.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Panel } from '../../components/panel.tsx';
import { messageOf } from '../../services/api-error.ts';
import { activityApi } from '../../services/insights-api.ts';

const SESSIONS_KEY = ['sessions'];

type RowProps = { session: DeviceSession; isBusy: boolean; onRevoke: () => void };

const SessionRow = ({ session, isBusy, onRevoke }: RowProps) => (
  <li className="flex flex-wrap items-center gap-3 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
    <div className="mr-auto min-w-0">
      <p>{session.device ?? 'Unknown device'}</p>
      <p className="text-sm text-muted-foreground">
        {session.isCurrent ? 'This device' : `Last used ${formatDateTime(session.lastUsedAt)}`}
      </p>
    </div>
    {!session.isCurrent && (
      <Button
        variant="outline"
        size="sm"
        disabled={isBusy}
        aria-label={`Sign out ${session.device ?? 'unknown device'}`}
        onClick={onRevoke}
      >
        Sign out
      </Button>
    )}
  </li>
);

/** Các thiết bị còn đăng nhập. `null` là đăng xuất mọi thiết bị khác. */
export function SessionList() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: SESSIONS_KEY, queryFn: activityApi.sessions });
  const refresh = () => queryClient.invalidateQueries({ queryKey: SESSIONS_KEY });
  const { mutate, isPending, error } = useMutation({
    mutationFn: (id: string | null) =>
      id === null ? activityApi.revokeOtherSessions() : activityApi.revokeSession(id),
    onSuccess: refresh,
    onError: () => {
      void refresh();
    },
  });
  // Vài phút đầu sau khi cập nhật website, máy chủ chưa biết phiên nào là phiên đang dùng. Khi đó không
  // cho đăng xuất thiết bị nào, để không tự đăng xuất chính mình.
  const isCurrentKnown = query.data?.some(({ isCurrent }) => isCurrent) ?? false;
  const hasOthers = isCurrentKnown && (query.data?.length ?? 0) > 1;
  return (
    <Panel
      title="Signed-in devices"
      action={
        hasOthers && (
          <Button
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={() => {
              mutate(null);
            }}
          >
            Sign out all other devices
          </Button>
        )
      }
    >
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      <QueryState query={query}>
        {(sessions) => (
          <ul>
            {sessions.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                isBusy={isPending || !isCurrentKnown}
                onRevoke={() => {
                  mutate(session.id);
                }}
              />
            ))}
          </ul>
        )}
      </QueryState>
      <p className="mt-4 text-sm text-muted-foreground">
        A signed-out device may keep working for up to 15 minutes.
      </p>
    </Panel>
  );
}
