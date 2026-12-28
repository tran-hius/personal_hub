import type { SecuritySummary } from '@personal-hub/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Panel } from '../../components/panel.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { useSecuritySummary } from './use-security.ts';

const Figure = ({ label, value }: { label: string; value: number }) => (
  <div className="flex flex-col-reverse justify-end">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="font-serif text-2xl font-semibold tabular-nums">{value}</dd>
  </div>
);

const SecurityFigures = ({ summary: { address, last24h } }: { summary: SecuritySummary }) => (
  <>
    <dl className="grid grid-cols-3 gap-4">
      <Figure label="Wrong passwords" value={last24h.failedLogins} />
      <Figure label="Blocked requests" value={last24h.blockedCalls} />
      <Figure label="Server errors" value={last24h.serverErrors} />
    </dl>
    <p className="mt-4 text-sm wrap-anywhere text-muted-foreground">
      {address === 'unknown'
        ? "The server can't read your network address."
        : `Your network as the server sees it: ${address}`}
    </p>
  </>
);

/** `action` là link tới trang Security, ở những trang khác. */
export const SecurityCard = ({ action }: { action?: ReactNode }) => (
  <Panel title="Security in the last 24 hours" action={action}>
    <QueryState query={useSecuritySummary()}>
      {(summary) => <SecurityFigures summary={summary} />}
    </QueryState>
  </Panel>
);

export const SecurityLink = () => (
  <Link to="/admin/security" className="text-sm whitespace-nowrap text-link hover:underline">
    View alerts
  </Link>
);
