import { ALERT_TEXTS, type SecurityAlert } from '@personal-hub/shared';
import { Dot } from '../../components/dot.tsx';
import { AlertActions } from './alert-actions.tsx';
import { SEVERITIES, whenOf } from './describe-alert.ts';

function AlertItem({ alert }: { alert: SecurityAlert }) {
  const { title, advice } = ALERT_TEXTS[alert.kind];
  const { label, color } = SEVERITIES[alert.severity];
  const isUnread = alert.readAt === null;
  return (
    <li className="grid gap-1 border-b py-4 text-sm first:pt-0 last:border-b-0 last:pb-0">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <Dot color={color} />
        <span className={isUnread ? 'text-base font-semibold' : 'text-base'}>{title}</span>
        <span className="text-muted-foreground">
          {label}
          {isUnread && ', unread'}
        </span>
      </p>
      <p>{advice}</p>
      <p className="text-muted-foreground tabular-nums">{whenOf(alert)}</p>
      {isUnread && <AlertActions kind={alert.kind} />}
    </li>
  );
}

export function AlertList({ alerts }: { alerts: SecurityAlert[] }) {
  if (alerts.length === 0)
    return (
      <p className="text-muted-foreground">
        Nothing unusual in the last 90 days. Alerts will show up here.
      </p>
    );
  return (
    <ul>
      {alerts.map((alert) => (
        <AlertItem key={alert.id} alert={alert} />
      ))}
    </ul>
  );
}
