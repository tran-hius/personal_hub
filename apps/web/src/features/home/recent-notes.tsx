import { Link } from 'react-router';
import { SectionLink } from '../site/section-link.tsx';
import { formatDay } from '../site/site-date.ts';
import type { ArticleCardData } from '../site/site-data.server.ts';
import { sitePaths } from '../site/site-paths.ts';

/** Vài ghi chú mới nhất, đứng cạnh danh sách bài trên màn hình rộng. */
export const RecentNotes = ({ notes }: { notes: ArticleCardData[] }) => (
  <section className="scroll-reveal">
    <div className="mb-6 flex items-baseline justify-between gap-6">
      <h2 className="text-3xl">Notes</h2>
      <SectionLink to={sitePaths.notes}>View all notes</SectionLink>
    </div>
    <ul className="grid gap-x-10 sm:grid-cols-2 xl:grid-cols-1">
      {notes.map(({ slug, title, excerpt, publishedAt }) => (
        <li key={slug} className="group relative grid content-start gap-2 border-t py-5">
          <h3 className="font-sans text-base font-semibold wrap-anywhere">
            <Link
              to={sitePaths.article(slug)}
              prefetch="intent"
              className="group-hover:underline after:absolute after:inset-0"
            >
              {title}
            </Link>
          </h3>
          {excerpt && (
            <p className="line-clamp-4 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
              {excerpt}
            </p>
          )}
          <time dateTime={publishedAt} className="text-sm text-muted-foreground">
            {formatDay(publishedAt)}
          </time>
        </li>
      ))}
    </ul>
  </section>
);
