import { Link } from 'react-router';
import { QueryState } from '../../components/query-state.tsx';
import { Panel } from '../../components/panel.tsx';
import { ActivityList } from '../activity/activity-list.tsx';
import { useAuditLogs } from '../activity/use-audit-logs.ts';

const VISIBLE = 5;

export function RecentActivityCard() {
  const query = useAuditLogs(1);
  return (
    <Panel
      title="Recent activity"
      action={
        <Link to="/admin/activity" className="text-sm text-link hover:underline">
          View all
        </Link>
      }
    >
      <QueryState query={query}>
        {({ data }) => <ActivityList logs={data.slice(0, VISIBLE)} />}
      </QueryState>
    </Panel>
  );
}
