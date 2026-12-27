import { Link } from 'react-router';
import { formatDuration } from '../../components/format-date.ts';
import { Panel } from '../../components/panel.tsx';
import { useTrash } from '../articles/article-lists.ts';
import { titleOf } from '../articles/title-of.ts';
import { useServerNow } from '../trash/use-server-now.ts';

const VISIBLE = 3;

/** Chỉ hiện khi có bài sắp bị xóa hẳn, để kịp khôi phục. */
export function TrashCard() {
  const { data, dataUpdatedAt } = useTrash(1);
  const now = useServerNow(data?.meta.serverTime, dataUpdatedAt);
  if (!data || data.data.length === 0) return null;
  return (
    <Panel
      title="About to be deleted"
      action={
        <Link to="/admin/trash" className="text-sm text-link hover:underline">
          Open trash
        </Link>
      }
    >
      <ul className="grid gap-2">
        {data.data.slice(0, VISIBLE).map((item) => (
          <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="min-w-0 wrap-anywhere">{titleOf(item)}</span>
            <span className="text-sm text-warning tabular-nums">
              {formatDuration(Date.parse(item.purgeAt) - now)} left
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
