import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { sitePaths } from '../site/site-paths.ts';
import { readingPlace, type ReadingPlace } from './reading-place.ts';

/** Link quay lại bài đang đọc dở. Trang tạo sẵn không biết ai đang đọc gì, nên chỉ hiện sau khi trang chạy. */
export function ContinueReading() {
  const [place, setPlace] = useState<ReadingPlace | null>(null);
  useEffect(() => {
    setPlace(readingPlace.find());
  }, []);
  if (!place) return null;
  return (
    <Link
      to={sitePaths.article(place.slug)}
      className="group flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border bg-card px-5 py-4"
    >
      <span className="text-sm text-muted-foreground">Continue reading</span>
      <span className="min-w-0 flex-1 basis-60 font-serif text-lg font-semibold wrap-anywhere group-hover:underline">
        {place.title}
      </span>
      <span className="text-sm text-muted-foreground tabular-nums">{place.percent}% read</span>
      <ArrowRight className="size-4 transition-transform duration-200 motion-safe:group-hover:translate-x-1" />
    </Link>
  );
}
