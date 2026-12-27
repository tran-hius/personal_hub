import { useLoaderData } from 'react-router';
import { Panel } from '../../components/panel.tsx';
import { pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { SeriesLinks } from '../../features/site/series-links.tsx';
import { seriesListOf } from '../../features/site/site-data.server.ts';
import { sitePaths } from '../../features/site/site-paths.ts';
import { loadSnapshot } from '../../services/snapshot.server.ts';

export const loader = async () => seriesListOf(await loadSnapshot());

export const meta = () =>
  pageMeta({
    path: sitePaths.series,
    title: 'Series',
    description: 'Posts meant to be read in order.',
  });

export default function SeriesListPage() {
  const series = useLoaderData<typeof loader>();
  return (
    <div className="max-w-2xl">
      <PageTitle title="Series">Posts meant to be read in order.</PageTitle>
      {series.length === 0 ? (
        <p>No series yet.</p>
      ) : (
        <Panel>
          <SeriesLinks series={series} />
        </Panel>
      )}
    </div>
  );
}
