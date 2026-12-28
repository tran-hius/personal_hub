import { Link } from 'react-router';
import { plural } from '../../components/plural.ts';
import type { TopicPath } from '../site/site-data.server.ts';
import { sitePaths } from '../site/site-paths.ts';
import { HomeSection } from './home-section.tsx';

/** Mỗi chủ đề kèm một bài nên đọc đầu tiên, để người mới không phải tự đoán. */
export const TopicPaths = ({ topics }: { topics: TopicPath[] }) => (
  <HomeSection title="Explore by topic">
    <ul className="grid gap-x-12 md:grid-cols-2">
      {topics.map(({ slug, name, articleCount, startWith }) => (
        <li key={slug} className="grid content-start gap-2 border-t py-6">
          <p className="flex flex-wrap items-baseline justify-between gap-x-4">
            <Link
              to={sitePaths.topic(slug)}
              prefetch="intent"
              className="font-serif text-2xl font-semibold wrap-anywhere hover:text-link"
            >
              {name}
            </Link>
            <span className="text-sm text-muted-foreground">{plural(articleCount, 'post')}</span>
          </p>
          {startWith && (
            <p className="wrap-anywhere text-muted-foreground">
              Start with{' '}
              <Link
                to={sitePaths.article(startWith.slug)}
                prefetch="intent"
                className="text-link hover:underline"
              >
                {startWith.title}
              </Link>
            </p>
          )}
        </li>
      ))}
    </ul>
  </HomeSection>
);
