import { useLoaderData } from 'react-router';
import { ArticleList } from '../../features/site/article-list.tsx';
import { pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { cardsOf } from '../../features/site/site-data.server.ts';
import { sitePaths } from '../../features/site/site-paths.ts';
import { loadSnapshot } from '../../services/snapshot.server.ts';

export const loader = async () => cardsOf(await loadSnapshot(), 'post');

export const meta = () =>
  pageMeta({
    path: sitePaths.posts,
    title: 'Posts',
    description: 'All posts on HieuTran.in.',
  });

export default function PostsPage() {
  const articles = useLoaderData<typeof loader>();
  return (
    <div className="max-w-4xl">
      <PageTitle title="Posts" />
      {articles.length === 0 ? <p>No posts published yet.</p> : <ArticleList articles={articles} />}
    </div>
  );
}
