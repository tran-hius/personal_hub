import { useLoaderData } from 'react-router';
import { ArticleList } from '../../features/site/article-list.tsx';
import { pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { cardsOf } from '../../features/site/site-data.server.ts';
import { sitePaths } from '../../features/site/site-paths.ts';
import { loadSnapshot } from '../../services/snapshot.server.ts';

export const loader = async () => cardsOf(await loadSnapshot(), 'project');

export const meta = () =>
  pageMeta({ path: sitePaths.projects, title: 'Projects', description: "Projects I've made." });

export default function ProjectsPage() {
  const articles = useLoaderData<typeof loader>();
  return (
    <div className="max-w-4xl">
      <PageTitle title="Projects" />
      {articles.length === 0 ? (
        <p>No projects published yet.</p>
      ) : (
        <ArticleList articles={articles} />
      )}
    </div>
  );
}
