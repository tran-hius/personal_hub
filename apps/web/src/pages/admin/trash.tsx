import { useState } from 'react';
import { adminMeta } from '../../components/admin-meta.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { Pagination } from '../../components/pagination.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Panel } from '../../components/panel.tsx';
import { useTrash } from '../../features/articles/article-lists.ts';
import { TrashRow } from '../../features/trash/trash-row.tsx';
import { useServerNow } from '../../features/trash/use-server-now.ts';

export const meta = adminMeta('Trash');

export default function TrashPage() {
  const [page, setPage] = useState(1);
  const query = useTrash(page);
  const now = useServerNow(query.data?.meta.serverTime, query.dataUpdatedAt);
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Trash"
        note="Posts here can be restored within 48 hours of being deleted."
      />
      <Panel>
        <QueryState query={query}>
          {({ data, meta }) => (
            <>
              {data.length === 0 && <p>The trash is empty.</p>}
              <ul>
                {data.map((item) => (
                  <TrashRow key={item.id} item={item} now={now} />
                ))}
              </ul>
              <Pagination meta={meta} onChange={setPage} />
            </>
          )}
        </QueryState>
      </Panel>
    </div>
  );
}
