import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { formatDay } from '../site/site-date.ts';
import type { ArticleCardData } from '../site/site-data.server.ts';
import { sitePaths } from '../site/site-paths.ts';

/** Chủ đề, ngày đăng, thời gian đọc. Màn hình rộng thì đứng thành cột riêng bên trái tiêu đề. */
const EntryMeta = ({ article }: { article: ArticleCardData }) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground md:flex-col md:items-start md:pt-2">
    {article.topics.map(({ slug, name }) => (
      <Link
        key={slug}
        to={sitePaths.topic(slug)}
        className="inline-flex min-h-6 items-center font-semibold wrap-anywhere text-link hover:underline"
      >
        {name}
      </Link>
    ))}
    <time dateTime={article.publishedAt}>{formatDay(article.publishedAt)}</time>
    <span>{article.readingMinutes} min read</span>
    {article.pinned && <span>Pinned</span>}
  </div>
);

const Entry = ({ article }: { article: ArticleCardData }) => (
  <li className="border-t py-10 last:border-b sm:py-12">
    <article className="grid gap-x-10 gap-y-4 md:grid-cols-[11rem_minmax(0,1fr)]">
      <EntryMeta article={article} />
      <div className="grid justify-items-start gap-4">
        <h3 className="max-w-[28ch] text-3xl leading-tight text-balance wrap-anywhere sm:text-4xl sm:leading-[1.15] lg:text-5xl lg:leading-[1.12]">
          <Link
            to={sitePaths.article(article.slug)}
            prefetch="intent"
            className="transition-colors duration-200 hover:text-link"
          >
            {article.title}
          </Link>
        </h3>
        <p className="line-clamp-3 max-w-[60ch] text-lg wrap-anywhere text-muted-foreground">
          {article.excerpt}
        </p>
        <Link
          to={sitePaths.article(article.slug)}
          prefetch="intent"
          className="group inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-border underline-offset-8 transition-colors duration-200 hover:text-link hover:decoration-link"
        >
          Read more<span className="sr-only">: {article.title}</span>
          <ArrowUpRight className="size-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </article>
  </li>
);

/** Bài viết gần đây ở trang chủ: danh sách kiểu mục lục tạp chí, chỉ có chữ, không dùng ảnh bìa. */
export const RecentPosts = ({ articles }: { articles: ArticleCardData[] }) => (
  <section className="scroll-reveal">
    <header className="mb-10 grid gap-3 sm:mb-14">
      <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
        From the journal
      </p>
      <h2 className="text-4xl sm:text-5xl">Recent posts</h2>
      <p className="max-w-[52ch] text-lg text-muted-foreground">
        Notes on what I'm learning, making and thinking about.
      </p>
    </header>
    {articles.length > 0 ? (
      <>
        <ol>
          {articles.map((article) => (
            <Entry key={article.slug} article={article} />
          ))}
        </ol>
        <Link
          to={sitePaths.posts}
          prefetch="intent"
          className="group mt-8 inline-flex min-h-11 items-center gap-2 font-semibold transition-colors duration-200 hover:text-link"
        >
          View all posts
          <ArrowRight className="size-4 transition-transform duration-200 motion-safe:group-hover:translate-x-1" />
        </Link>
      </>
    ) : (
      <p className="border-y py-10 text-lg text-muted-foreground">
        No posts yet. The first one will show up here.
      </p>
    )}
  </section>
);
