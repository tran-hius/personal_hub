import { CountUp } from '../../components/count-up.tsx';
import { DataChart } from '../../components/data-chart.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Panel } from '../../components/panel.tsx';
import { useArticles, usePublishedArticles } from '../articles/article-lists.ts';
import { postsByMonth } from './posts-by-month.ts';

const Total = ({ count, label }: { count: number; label: string }) => (
  <p>
    <span className="font-serif text-3xl font-semibold">
      <CountUp to={count} />
    </span>{' '}
    <span className="text-muted-foreground">{label}</span>
  </p>
);

/** Mỗi tháng đăng được bao nhiêu bài, trong một năm gần đây. */
export function PublishingCard({ now }: { now: Date }) {
  const published = usePublishedArticles();
  const drafts = useArticles({ page: 1, status: 'draft' });
  return (
    <Panel title="Posts published per month">
      <QueryState query={published}>
        {(articles) => (
          <div className="grid gap-6">
            <div className="flex flex-wrap gap-x-8 gap-y-2">
              <Total count={articles.length} label="published" />
              {drafts.data && (
                <Total
                  count={drafts.data.meta.total}
                  label={drafts.data.meta.total === 1 ? 'draft' : 'drafts'}
                />
              )}
            </div>
            <DataChart
              shape="bar"
              caption="Number of posts published each month"
              unit="posts"
              points={postsByMonth(articles, now)}
            />
          </div>
        )}
      </QueryState>
    </Panel>
  );
}
