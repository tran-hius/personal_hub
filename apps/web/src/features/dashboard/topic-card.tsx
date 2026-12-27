import type { AdminTopic } from '@personal-hub/shared';
import { Link } from 'react-router';
import { CountUp } from '../../components/count-up.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Panel } from '../../components/panel.tsx';
import { Dot } from '../../components/dot.tsx';
import { topicColors } from '../topics/topic-colors.ts';
import { useTopics } from '../topics/use-topics.ts';

function TopicBars({ topics }: { topics: AdminTopic[] }) {
  const colors = topicColors(topics.map(({ id }) => id));
  const most = Math.max(1, ...topics.map(({ articleCount }) => articleCount));
  return (
    <ul className="grid gap-3">
      {topics.map(({ id, name, articleCount }) => (
        <li key={id}>
          <Link
            to={`/admin/articles?topicId=${id}`}
            className="flex items-center gap-2 text-sm hover:underline"
          >
            <Dot color={colors.get(id)} />
            <span className="mr-auto min-w-0 wrap-anywhere">{name}</span>
            <span className="text-muted-foreground">
              <CountUp to={articleCount} /> {articleCount === 1 ? 'post' : 'posts'}
            </span>
          </Link>
          <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{ width: `${(articleCount / most) * 100}%`, background: colors.get(id) }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TopicCard() {
  const query = useTopics();
  return (
    <Panel
      title="Posts by topic"
      action={
        <Link to="/admin/topics" className="text-sm text-link hover:underline">
          Edit topics
        </Link>
      }
    >
      <QueryState query={query}>
        {(topics) =>
          topics.length === 0 ? (
            <p className="text-muted-foreground">
              No topics yet. Topics help readers find related posts.
            </p>
          ) : (
            <TopicBars topics={topics} />
          )
        }
      </QueryState>
    </Panel>
  );
}
