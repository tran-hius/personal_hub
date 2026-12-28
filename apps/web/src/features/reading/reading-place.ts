import { attempt } from '../../services/browser-storage.ts';

export type ReadingPlace = { slug: string; title: string; percent: number };
type Saved = ReadingPlace & { at: number };

const KEY = 'personal-hub:reading';
const KEEP_MS = 30 * 24 * 60 * 60_000;
/** Dưới mức này là mới mở ra xem, trên mức kia là coi như đọc hết, vì cuối bài còn phần giới thiệu và link. */
const [STARTED, FINISHED] = [5, 90];
export const isFinished = (percent: number) => percent >= FINISHED;

const isSaved = (value: unknown): value is Saved => {
  const { slug, title, percent, at } = (value ?? {}) as Partial<Record<keyof Saved, unknown>>;
  return (
    typeof slug === 'string' &&
    typeof title === 'string' &&
    typeof percent === 'number' &&
    typeof at === 'number'
  );
};

const read = (): Saved | null =>
  attempt(() => {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return isSaved(value) ? value : null;
  }, null);

/** Bài người đọc đang đọc dở, chỉ nằm trong trình duyệt của họ. Giữ một bài gần nhất. */
export const readingPlace = {
  find(now = Date.now()): ReadingPlace | null {
    const saved = read();
    return saved && now - saved.at < KEEP_MS ? saved : null;
  },

  save(place: ReadingPlace, now = Date.now()): void {
    if (place.percent < STARTED) return;
    attempt(() => {
      if (!isFinished(place.percent))
        localStorage.setItem(KEY, JSON.stringify({ ...place, at: now } satisfies Saved));
      // Đọc hết bài này không có nghĩa là đã đọc hết bài khác đang dở.
      else if (read()?.slug === place.slug) localStorage.removeItem(KEY);
    }, undefined);
  },
};
