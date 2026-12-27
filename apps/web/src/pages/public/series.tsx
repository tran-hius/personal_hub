import { plural } from '../../components/plural.ts';
import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from 'react-router';
import { ArticleList } from '../../features/site/article-list.tsx';
import { loadPage } from '../../features/site/load-page.server.ts';
import { NOT_FOUND_META, pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { seriesPageOf } from '../../features/site/site-data.server.ts';
import { sitePaths } from '../../features/site/site-paths.ts';

export const loader = ({ params }: LoaderFunctionArgs) =>
  loadPage((snapshot) => seriesPageOf(snapshot, params.slug));

export const meta: MetaFunction<typeof loader> = ({ loaderData }) =>
  loaderData
    ? pageMeta({
        path: sitePaths.oneSeries(loaderData.series.slug),
        title: loaderData.series.name,
        description:
          loaderData.series.description ||
          `A series of ${plural(loaderData.series.articleCount, 'post')}.`,
      })
    : NOT_FOUND_META;

export { MissingPage as ErrorBoundary } from '../../features/site/not-found.tsx';

export default function SeriesPage() {
  const { series, articles } = useLoaderData<typeof loader>();
  return (
    <div className="max-w-4xl">
      <PageTitle title={series.name}>
        {series.description ||
          `A series of ${plural(series.articleCount, 'post')}, best read in order.`}
      </PageTitle>
      <ArticleList articles={articles} isNumbered />
    </div>
  );
}
