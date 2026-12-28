import { useEffect, useRef } from 'react';
import { isFinished, readingPlace, type ReadingPlace } from './reading-place.ts';

const WRITE_DELAY_MS = 500;

/** Đã cuộn qua bao nhiêu phần trăm của `element`. Bài ngắn hơn màn hình thì coi như đã đọc hết. */
function percentRead(element: Element): number {
  const { top, height } = element.getBoundingClientRect();
  const distance = height - window.innerHeight;
  return distance <= 0 ? 100 : Math.min(100, Math.max(0, Math.round((-top / distance) * 100)));
}

/** Nhớ chỗ đang đọc của một bài. Gắn `ref` vào phần thân bài. */
export function useReadingPlace({ slug, title }: Omit<ReadingPlace, 'percent'>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: number | undefined;
    let hasFinished = false;
    const save = () => {
      timer = undefined;
      // Đọc hết rồi cuộn ngược lên xem lại thì vẫn là đã đọc hết.
      if (!ref.current || hasFinished) return;
      const percent = percentRead(ref.current);
      hasFinished = isFinished(percent);
      readingPlace.save({ slug, title, percent });
    };
    const onScroll = () => {
      timer ??= window.setTimeout(save, WRITE_DELAY_MS);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
    };
  }, [slug, title]);
  return ref;
}
