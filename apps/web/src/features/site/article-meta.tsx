import { Link } from 'react-router';
import { cn } from '../../components/ui/cn.ts';
import { formatDay } from './site-date.ts';
import type { ArticleCardData } from './site-data.server.ts';
import { sitePaths } from './site-paths.ts';

type ArticleMetaProps = {
  article: Pick<ArticleCardData, 'topics' | 'publishedAt' | 'readingMinutes'>;
  className?: string;
};

/** Ngày đăng, thời gian đọc và các chủ đề của một bài. */
export const ArticleMeta = ({ article, className }: ArticleMetaProps) => (
  <p
    className={cn(
      'relative flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground',
      className,
    )}
  >
    <time dateTime={article.publishedAt}>{formatDay(article.publishedAt)}</time>
    <span>{article.readingMinutes} min read</span>
    {article.topics.map(({ slug, name }) => (
      <Link
        key={slug}
        to={sitePaths.topic(slug)}
        className="inline-flex min-h-6 min-w-0 items-center wrap-anywhere text-link hover:underline"
      >
        {name}
      </Link>
    ))}
  </p>
);
