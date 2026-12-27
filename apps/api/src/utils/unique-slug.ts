import { toSlug } from '@personal-hub/shared';

const MAX_LENGTH = 110;

type Options = {
  taken: string[];
  /** Dùng khi tên không có chữ hay số nào chuyển sang slug được. */
  fallback: string;
};

/** Slug theo tên, thêm số ở cuối khi đã có nơi khác dùng. */
export function uniqueSlug(name: string, { taken, fallback }: Options): string {
  const base = toSlug(name, MAX_LENGTH) || fallback;
  let candidate = base;
  for (let number = 2; taken.includes(candidate); number++) candidate = `${base}-${number}`;
  return candidate;
}
