import { adminMeta } from '../../components/admin-meta.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Panel } from '../../components/panel.tsx';
import { NewTopicForm } from '../../features/topics/new-topic-form.tsx';
import { TopicList } from '../../features/topics/topic-list.tsx';
import { useTopics } from '../../features/topics/use-topics.ts';

export const meta = adminMeta('Topics');

export default function TopicsPage() {
  const query = useTopics();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Topics" note="The order here is the order on the public site." />
      <Panel>
        <NewTopicForm />
        <QueryState query={query}>{(topics) => <TopicList topics={topics} />}</QueryState>
      </Panel>
    </div>
  );
}
