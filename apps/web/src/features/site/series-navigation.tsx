import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '../../components/ui/cn.ts';
import { SeriesBar } from './series-progress.tsx';
import type { SeriesPlace } from './site-data.server.ts';
import { sitePaths } from './site-paths.ts';

type SeriesLabelProps = { place: SeriesPlace; article: string };

/** Ở đầu bài: bài là phần nào của chuỗi nào, và những phần người đọc đã đọc. */
export const SeriesLabel = ({ place: { slug, name, part, steps }, article }: SeriesLabelProps) => (
  <nav aria-label="Series parts" className="grid gap-1">
    <p className="text-sm wrap-anywhere text-muted-foreground">
      Part {part} of {steps.length} in{' '}
      <Link to={sitePaths.oneSeries(slug)} className="text-link hover:underline">
        {name}
      </Link>
    </p>
    <SeriesBar steps={steps} slug={article} />
  </nav>
);

type StepProps = { step: NonNullable<SeriesPlace['next']>; isNext: boolean };

const Step = ({ step: { slug, title }, isNext }: StepProps) => (
  <Link
    to={sitePaths.article(slug)}
    rel={isNext ? 'next' : 'prev'}
    prefetch="intent"
    className={cn(
      'group grid grid-cols-1 content-start gap-1 rounded-xl border bg-card p-5',
      isNext && 'sm:col-start-2 sm:text-right',
    )}
  >
    <span
      className={cn(
        'flex items-center gap-2 text-sm text-muted-foreground',
        isNext && 'sm:justify-end',
      )}
    >
      {!isNext && <ArrowLeft className="size-4" />}
      {isNext ? 'Next post' : 'Previous post'}
      {isNext && <ArrowRight className="size-4" />}
    </span>
    <span className="font-serif text-lg font-semibold wrap-anywhere group-hover:underline">
      {title}
    </span>
  </Link>
);

/** Bài trước và bài sau trong chuỗi, đặt ở cuối bài. */
export function SeriesNavigation({ place: { name, previous, next } }: { place: SeriesPlace }) {
  if (!previous && !next) return null;
  return (
    <nav aria-label={`Series ${name}`} className="mt-14 grid gap-4 sm:grid-cols-2">
      {previous && <Step key={previous.slug} step={previous} isNext={false} />}
      {next && <Step key={next.slug} step={next} isNext />}
    </nav>
  );
}
