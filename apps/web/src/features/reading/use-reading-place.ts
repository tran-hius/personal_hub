import { useEffect, useRef } from 'react';
import { finishedPosts } from './finished-posts.ts';
import { isFinished, readingPlace, type ReadingPlace } from './reading-place.ts';

const WRITE_DELAY_MS = 500;

/** Ảnh chưa tải thì chưa có chiều cao, nên bài trông ngắn hơn thật. */
const isStillLoading = (element: Element) =>
  [...element.querySelectorAll('img')].some(({ complete }) => !complete);

/** Đã cuộn qua bao nhiêu phần trăm của `element`. Bài ngắn hơn màn hình thì coi như đã đọc hết. */
function percentRead(element: Element): number {
  const { top, height } = element.getBoundingClientRect();
  const distance = height - window.innerHeight;
  if (distance <= 0) return isStillLoading(element) ? 0 : 100;
  return Math.min(100, Math.max(0, Math.round((-top / distance) * 100)));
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
      if (hasFinished) finishedPosts.add(slug);
      readingPlace.save({ slug, title, percent });
    };
    const onScroll = () => {
      timer ??= window.setTimeout(save, WRITE_DELAY_MS);
    };
    // Bài ngắn hiện hết ngay từ đầu, không có gì để cuộn.
    onScroll();
    const body = ref.current;
    // Sự kiện tải ảnh không nổi lên, nên phải bắt ở chiều đi xuống.
    body?.addEventListener('load', onScroll, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      body?.removeEventListener('load', onScroll, true);
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
    };
  }, [slug, title]);
  return ref;
}
