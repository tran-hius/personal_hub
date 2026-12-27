import { useSearchParams } from 'react-router';
import { adminMeta } from '../../components/admin-meta.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { Pagination } from '../../components/pagination.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { ArticleFilters } from '../../features/articles/article-filters.tsx';
import { Panel } from '../../components/panel.tsx';
import { useArticles } from '../../features/articles/article-lists.ts';
import { ArticleTable } from '../../features/articles/article-table.tsx';
import { NewArticleButton } from '../../features/articles/new-article-button.tsx';
import { readFilter } from '../../features/articles/read-filter.ts';

export const meta = adminMeta('Posts');

export default function ArticlesPage() {
  // Bộ lọc nằm trên đường dẫn, nên quay lại từ trình soạn vẫn đúng danh sách cũ.
  const [params, setParams] = useSearchParams();
  const filter = readFilter(params);
  const query = useArticles(filter);
  const change = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  };

  return (
    <>
      <PageHeader title="Posts">
        <NewArticleButton />
      </PageHeader>
      <Panel>
        <ArticleFilters filter={filter} onChange={change} />
        <QueryState query={query}>
          {({ data, meta }) => (
            <>
              {data.length === 0 ? (
                <p className="py-8 text-center text-muted-foreground">No posts here.</p>
              ) : (
                <ArticleTable articles={data} />
              )}
              <Pagination
                meta={meta}
                onChange={(page) => {
                  change('page', String(page));
                }}
              />
            </>
          )}
        </QueryState>
      </Panel>
    </>
  );
}
