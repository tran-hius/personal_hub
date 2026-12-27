import type { ArticleListItem, ArticleStatus } from '@personal-hub/shared';
import { Pin } from 'lucide-react';
import { Link } from 'react-router';
import { formatDateTime } from '../../components/format-date.ts';
import { QueryState } from '../../components/query-state.tsx';
import { Panel } from '../../components/panel.tsx';
import { useArticles } from '../articles/article-lists.ts';
import { titleOf } from '../articles/title-of.ts';

const VISIBLE = 5;

const Item = ({ article }: { article: ArticleListItem }) => (
  <li className="flex flex-wrap items-baseline gap-x-4 border-b py-3 last:border-b-0 last:pb-0">
    <Link
      to={`/admin/articles/${article.id}`}
      className="mr-auto min-w-0 font-serif text-lg font-semibold wrap-anywhere underline-offset-4 hover:underline"
    >
      {titleOf(article)}
    </Link>
    {article.pinned && <Pin className="size-3.5 self-center" aria-label="Pinned" />}
    <time
      dateTime={article.updatedAt}
      className="text-sm text-muted-foreground tabular-nums"
      title="Last edited"
    >
      {formatDateTime(article.updatedAt)}
    </time>
  </li>
);

type ArticleCardProps = { title: string; status: ArticleStatus; empty: string };

/** Vài bài mới sửa gần đây nhất ở một trạng thái. */
export function ArticleCard({ title, status, empty }: ArticleCardProps) {
  const query = useArticles({ page: 1, status });
  const total = query.data?.meta.total ?? 0;
  return (
    <Panel
      title={title}
      action={
        total > 0 && (
          <Link
            to={`/admin/articles?status=${status}`}
            className="text-sm text-link hover:underline"
          >
            View all {total}
          </Link>
        )
      }
    >
      <QueryState query={query}>
        {({ data }) =>
          data.length === 0 ? (
            <p className="text-muted-foreground">{empty}</p>
          ) : (
            <ul>
              {data.slice(0, VISIBLE).map((article) => (
                <Item key={article.id} article={article} />
              ))}
            </ul>
          )
        }
      </QueryState>
    </Panel>
  );
}
