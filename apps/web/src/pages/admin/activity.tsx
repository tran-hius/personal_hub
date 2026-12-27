import { useState } from 'react';
import { adminMeta } from '../../components/admin-meta.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { Pagination } from '../../components/pagination.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Panel } from '../../components/panel.tsx';
import { ActivityList } from '../../features/activity/activity-list.tsx';
import { SessionList } from '../../features/activity/session-list.tsx';
import { useAuditLogs } from '../../features/activity/use-audit-logs.ts';

export const meta = adminMeta('Activity');

export default function ActivityPage() {
  const [page, setPage] = useState(1);
  const query = useAuditLogs(page);
  return (
    <>
      <PageHeader
        title="Activity"
        note="The log is kept for one year and never records post content."
      />
      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <Panel title="Activity log">
          <QueryState query={query}>
            {({ data, meta: pageMeta }) => (
              <>
                <ActivityList logs={data} />
                <Pagination meta={pageMeta} onChange={setPage} />
              </>
            )}
          </QueryState>
        </Panel>
        <SessionList />
      </div>
    </>
  );
}
