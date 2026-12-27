import { plural } from '../../components/plural.ts';
import type { PublicTopic } from '@personal-hub/shared';
import { Link } from 'react-router';
import { Dot } from '../../components/dot.tsx';
import { topicColors } from '../topics/topic-colors.ts';
import { sitePaths } from './site-paths.ts';

/** Các chủ đề kèm số bài, theo thứ tự chủ trang đã sắp. */
export function TopicLinks({ topics }: { topics: PublicTopic[] }) {
  const colors = topicColors(topics.map(({ slug }) => slug));
  return (
    <ul>
      {topics.map(({ slug, name, articleCount }) => (
        <li key={slug} className="border-b last:border-b-0">
          <Link
            to={sitePaths.topic(slug)}
            className="flex min-h-11 items-center gap-3 py-2 hover:underline"
          >
            <Dot color={colors.get(slug)} />
            <span className="min-w-0 flex-1 wrap-anywhere">{name}</span>
            <span className="text-sm text-muted-foreground tabular-nums">
              {plural(articleCount, 'post')}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
