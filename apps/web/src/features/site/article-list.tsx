import { Check, Pin } from 'lucide-react';
import { Link } from 'react-router';
import { ArticleMeta } from './article-meta.tsx';
import { CoverImage } from './cover-image.tsx';
import type { ArticleCardData } from './site-data.server.ts';
import { sitePaths } from './site-paths.ts';

type ItemProps = {
  article: ArticleCardData;
  heading: 'h2' | 'h3';
  number?: number | undefined;
  isRead: boolean;
};

/** Cả dòng bấm được nhờ lớp phủ của link tiêu đề. Link chủ đề nằm trên lớp phủ đó. */
function ArticleItem({ article, heading: Heading, number, isRead }: ItemProps) {
  const { slug, title, excerpt, cover, pinned } = article;
  return (
    <li className="group relative flex gap-5 border-b py-6 first:pt-0 last:border-b-0 last:pb-0">
      {number !== undefined && (
        <span className="font-serif text-3xl leading-none font-semibold text-link tabular-nums">
          {number}
        </span>
      )}
      <div className="grid min-w-0 flex-1 content-start gap-2">
        <Heading className="text-xl sm:text-2xl">
          <Link
            to={sitePaths.article(slug)}
            prefetch="intent"
            className="wrap-anywhere group-hover:underline after:absolute after:inset-0"
          >
            {title}
          </Link>
        </Heading>
        {excerpt && <p className="line-clamp-3 wrap-anywhere text-muted-foreground">{excerpt}</p>}
        <ArticleMeta article={article} className="mt-1" />
        {isRead && (
          <p className="flex items-center gap-1.5 text-sm text-link">
            <Check className="size-3.5" /> Read
          </p>
        )}
        {pinned && number === undefined && (
          <p className="flex items-center gap-1.5 text-sm">
            <Pin className="size-3.5" /> Pinned post
          </p>
        )}
      </div>
      {cover && (
        <CoverImage
          cover={cover}
          width={200}
          className="aspect-4/3 h-fit w-24 shrink-0 rounded-md sm:w-44"
        />
      )}
    </li>
  );
}

type ArticleListProps = {
  articles: ArticleCardData[];
  /** Cấp tiêu đề của từng bài, tùy tiêu đề đứng trên danh sách. */
  heading?: 'h2' | 'h3';
  /** Đánh số khi thứ tự có ý nghĩa, như trong chuỗi bài. */
  isNumbered?: boolean;
  /** Các bài người đọc đã đọc hết, để có dấu tích. */
  finished?: ReadonlySet<string>;
};

export const ArticleList = ({
  articles,
  heading = 'h2',
  isNumbered = false,
  finished,
}: ArticleListProps) => (
  <ul>
    {articles.map((article, index) => (
      <ArticleItem
        key={article.slug}
        article={article}
        heading={heading}
        number={isNumbered ? index + 1 : undefined}
        isRead={finished?.has(article.slug) ?? false}
      />
    ))}
  </ul>
);
