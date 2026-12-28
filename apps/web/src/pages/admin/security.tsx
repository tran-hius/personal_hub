import type { SecurityAlert } from '@personal-hub/shared';
import { useState } from 'react';
import { adminMeta } from '../../components/admin-meta.ts';
import { Notice } from '../../components/notice.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { Pagination } from '../../components/pagination.tsx';
import { Panel } from '../../components/panel.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Button } from '../../components/ui/button.tsx';
import { PasswordPanel } from '../../features/account/password-panel.tsx';
import { TwoFactorPanel } from '../../features/account/two-factor-panel.tsx';
import { AlertList } from '../../features/security/alert-list.tsx';
import { SecurityCard } from '../../features/security/security-card.tsx';
import { TestAlertButton } from '../../features/security/test-alert-button.tsx';
import { useMarkAlertsRead, useSecurityAlerts } from '../../features/security/use-security.ts';
import { messageOf } from '../../services/api-error.ts';

export const meta = adminMeta('Security');

const unreadIds = (alerts: SecurityAlert[] = []) =>
  alerts.filter(({ readAt }) => readAt === null).map(({ id }) => id);

function AlertsPanel() {
  const [page, setPage] = useState(1);
  const query = useSecurityAlerts(page);
  const markRead = useMarkAlertsRead();
  const ids = unreadIds(query.data?.data);
  return (
    <Panel
      title="Alerts"
      action={
        ids.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={markRead.isPending}
            onClick={() => {
              markRead.mutate(ids);
            }}
          >
            Mark these as read
          </Button>
        )
      }
    >
      {markRead.error && (
        <Notice tone="error" className="mb-4">
          {messageOf(markRead.error)}
        </Notice>
      )}
      <QueryState query={query}>
        {({ data, meta: pageMeta }) => (
          <>
            <AlertList alerts={data} />
            <Pagination meta={pageMeta} onChange={setPage} />
          </>
        )}
      </QueryState>
    </Panel>
  );
}

export default function SecurityPage() {
  return (
    <>
      <PageHeader
        title="Security"
        note="Unusual events from the last 90 days. Visitors' network addresses are never saved."
      />
      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <AlertsPanel />
        <div className="grid min-w-0 gap-5">
          <SecurityCard />
          <TwoFactorPanel />
          <div id="change-password" className="scroll-mt-6">
            <PasswordPanel />
          </div>
          <Panel title="Check that alerts work">
            <TestAlertButton />
          </Panel>
        </div>
      </div>
    </>
  );
}
