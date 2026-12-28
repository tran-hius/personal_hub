import { plural } from '../../components/plural.ts';
import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from 'react-router';
import { useFinishedPosts } from '../../features/reading/finished-posts.ts';
import { ArticleList } from '../../features/site/article-list.tsx';
import { loadPage } from '../../features/site/load-page.server.ts';
import { NOT_FOUND_META, pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { SeriesNextPart } from '../../features/site/series-progress.tsx';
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
  const finished = useFinishedPosts(series.slug);
  return (
    <div className="max-w-4xl">
      <PageTitle title={series.name}>
        {series.description ||
          `A series of ${plural(series.articleCount, 'post')}, best read in order.`}
      </PageTitle>
      <SeriesNextPart slugs={articles.map(({ slug }) => slug)} finished={finished} />
      <ArticleList articles={articles} isNumbered finished={finished} />
    </div>
  );
}
