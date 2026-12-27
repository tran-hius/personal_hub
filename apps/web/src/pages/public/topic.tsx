import { plural } from '../../components/plural.ts';
import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from 'react-router';
import { ArticleList } from '../../features/site/article-list.tsx';
import { loadPage } from '../../features/site/load-page.server.ts';
import { NOT_FOUND_META, pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { topicPageOf } from '../../features/site/site-data.server.ts';
import { sitePaths } from '../../features/site/site-paths.ts';

export const loader = ({ params }: LoaderFunctionArgs) =>
  loadPage((snapshot) => topicPageOf(snapshot, params.slug));

export const meta: MetaFunction<typeof loader> = ({ loaderData }) =>
  loaderData
    ? pageMeta({
        path: sitePaths.topic(loaderData.topic.slug),
        title: loaderData.topic.name,
        description: `Posts about ${loaderData.topic.name}.`,
      })
    : NOT_FOUND_META;

export { MissingPage as ErrorBoundary } from '../../features/site/not-found.tsx';

export default function TopicPage() {
  const { topic, articles } = useLoaderData<typeof loader>();
  return (
    <div className="max-w-4xl">
      <PageTitle title={topic.name}>{plural(topic.articleCount, 'post')}</PageTitle>
      <ArticleList articles={articles} />
    </div>
  );
}
