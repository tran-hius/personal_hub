import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { cn } from '../../components/ui/cn.ts';
import { useFinishedPosts } from '../reading/finished-posts.ts';
import type { SeriesPlace } from './site-data.server.ts';
import { sitePaths } from './site-paths.ts';

type Steps = SeriesPlace['steps'];
/** Nhiều phần hơn nữa thì mỗi vạch quá nhỏ để bấm. */
const MAX_BARS = 24;

type SeriesBarProps = { steps: Steps; slug: string };

/** Mỗi phần một vạch: đã đọc, đang mở, chưa đọc. */
export function SeriesBar({ steps, slug: current }: SeriesBarProps) {
  const finished = useFinishedPosts(current);
  if (steps.length > MAX_BARS) return null;
  return (
    <ol className="flex max-w-md gap-1.5">
      {steps.map(({ slug, title }, index) => (
        <li key={slug} className="flex-1">
          <Link
            to={sitePaths.article(slug)}
            title={title}
            aria-label={`Part ${index + 1}: ${title}${finished.has(slug) ? ', read' : ''}`}
            aria-current={slug === current ? 'page' : undefined}
            className="group block py-2.5"
          >
            <span
              className={cn(
                'block h-1 rounded-full bg-input group-hover:bg-muted-foreground',
                finished.has(slug) && 'bg-primary',
                slug === current && 'h-1.5 bg-foreground',
              )}
            />
          </Link>
        </li>
      ))}
    </ol>
  );
}

type NextPartProps = { slugs: string[]; finished: ReadonlySet<string> };

/** Đã đọc mấy phần, và nút tới phần đầu tiên chưa đọc. */
export function SeriesNextPart({ slugs, finished }: NextPartProps) {
  const readCount = slugs.filter((slug) => finished.has(slug)).length;
  const next = slugs.findIndex((slug) => !finished.has(slug));
  const nextSlug = slugs[next];
  return (
    <div className="mb-10 flex flex-wrap items-center gap-4">
      {nextSlug !== undefined && (
        <Button asChild>
          <Link to={sitePaths.article(nextSlug)}>
            {readCount === 0 ? 'Start with' : 'Continue with'} part {next + 1} <ArrowRight />
          </Link>
        </Button>
      )}
      <p role="status" className="text-sm text-muted-foreground tabular-nums">
        {nextSlug === undefined
          ? `You've read ${slugs.length === 1 ? 'this series' : `all ${slugs.length} parts`}.`
          : readCount > 0 && `${readCount} of ${slugs.length} read`}
      </p>
    </div>
  );
}
