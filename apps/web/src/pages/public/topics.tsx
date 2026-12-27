import { useLoaderData } from 'react-router';
import { Panel } from '../../components/panel.tsx';
import { pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { sitePaths } from '../../features/site/site-paths.ts';
import { TopicLinks } from '../../features/site/topic-links.tsx';
import { loadSnapshot } from '../../services/snapshot.server.ts';

export const loader = async () => (await loadSnapshot()).topics;

export const meta = () =>
  pageMeta({ path: sitePaths.topics, title: 'Topics', description: 'Posts grouped by topic.' });

export default function TopicsPage() {
  const topics = useLoaderData<typeof loader>();
  return (
    <div className="max-w-2xl">
      <PageTitle title="Topics" />
      {topics.length === 0 ? (
        <p>No topics yet.</p>
      ) : (
        <Panel>
          <TopicLinks topics={topics} />
        </Panel>
      )}
    </div>
  );
}
