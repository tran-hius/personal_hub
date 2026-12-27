import type { AuditLog } from '@personal-hub/shared';
import { formatDateTime } from '../../components/format-date.ts';
import { Dot } from '../../components/dot.tsx';
import { describeActivity, isSuspicious } from './describe-activity.ts';

export function ActivityList({ logs }: { logs: AuditLog[] }) {
  if (logs.length === 0) return <p className="text-muted-foreground">No activity yet.</p>;
  return (
    <ul>
      {logs.map((log) => (
        <li
          key={log.id}
          className="flex flex-wrap items-baseline gap-x-3 border-b py-2.5 text-sm first:pt-0 last:border-b-0 last:pb-0"
        >
          <Dot color={isSuspicious(log) ? 'var(--warning)' : 'var(--primary)'} />
          <span className="min-w-0 flex-1 wrap-anywhere">{describeActivity(log)}</span>
          <time dateTime={log.at} className="text-muted-foreground tabular-nums">
            {formatDateTime(log.at)}
          </time>
        </li>
      ))}
    </ul>
  );
}
