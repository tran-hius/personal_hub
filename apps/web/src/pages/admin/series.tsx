import type { AdminSeries } from '@personal-hub/shared';
import { adminMeta } from '../../components/admin-meta.ts';
import { NewNameForm } from '../../components/new-name-form.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Panel } from '../../components/panel.tsx';
import { useAllArticles } from '../../features/articles/article-lists.ts';
import { SeriesCard } from '../../features/series/series-card.tsx';
import { useSeriesList, useSeriesMutation } from '../../features/series/use-series.ts';
import { seriesApi } from '../../services/site-api.ts';

export const meta = adminMeta('Series');

function SeriesList({ all }: { all: AdminSeries[] }) {
  const { data: articles = [] } = useAllArticles();
  const taken = new Set(all.flatMap(({ articles }) => articles.map(({ id }) => id)));
  const freeArticles = articles.filter(({ id }) => !taken.has(id));
  if (all.length === 0)
    return (
      <p className="text-muted-foreground">
        No series yet. Create one when you have a few posts meant to be read in order.
      </p>
    );
  return all.map((series) => (
    <SeriesCard key={series.id} series={series} freeArticles={freeArticles} />
  ));
}

export default function SeriesPage() {
  const query = useSeriesList();
  const creation = useSeriesMutation(seriesApi.create);
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Series"
        note="Group posts meant to be read in order. A post can belong to only one series."
      />
      <div className="grid gap-5">
        <Panel>
          <NewNameForm label="New series" maxLength={100} creation={creation} />
        </Panel>
        <QueryState query={query}>{(all) => <SeriesList all={all} />}</QueryState>
      </div>
    </div>
  );
}
