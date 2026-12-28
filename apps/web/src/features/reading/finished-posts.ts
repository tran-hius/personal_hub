import { useEffect, useState } from 'react';
import { attempt } from '../../services/browser-storage.ts';

const KEY = 'personal-hub:finished';
/** Đủ cho nhiều năm đọc, mà bộ nhớ trình duyệt không phình mãi. */
const MAX_KEPT = 500;

const read = (): string[] =>
  attempt(() => {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((slug) => typeof slug === 'string') : [];
  }, []);

/** Các bài đã đọc hết, chỉ nằm trong trình duyệt của người đọc (BR-55). */
export const finishedPosts = {
  list: read,

  add(slug: string): void {
    const others = read().filter((other) => other !== slug);
    attempt(() => {
      localStorage.setItem(KEY, JSON.stringify([...others, slug].slice(-MAX_KEPT)));
    }, undefined);
  },
};

const NONE: ReadonlySet<string> = new Set();

/** Trang tạo sẵn không biết ai đã đọc gì, nên lúc đầu luôn trống. `page` đổi thì đọc lại. */
export function useFinishedPosts(page: string): ReadonlySet<string> {
  const [finished, setFinished] = useState(NONE);
  useEffect(() => {
    setFinished(new Set(finishedPosts.list()));
  }, [page]);
  return finished;
}
