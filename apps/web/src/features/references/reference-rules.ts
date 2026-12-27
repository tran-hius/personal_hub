import type { Reference } from '@personal-hub/shared';

export const REFERENCE_TYPES: Record<Reference['type'], string> = {
  web: 'Trang web',
  documentation: 'Technical documentation',
  paper: 'Research paper',
  pdf: 'PDF',
  publication: 'Other publication',
  manual: 'Custom',
};

export type ReferenceProblems = Partial<Record<keyof Reference, string>>;

const KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PARTIAL_DATE = /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/;

const isWebAddress = (value: string) =>
  URL.canParse(value) && /^https?:$/.test(new URL(value).protocol);

/** Bỏ trống cũng hợp lệ. `2026-02-30` đúng dạng nhưng không phải là ngày có thật. */
function isRealDate(value: string | null): boolean {
  if (value === null) return true;
  if (!PARTIAL_DATE.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const isFullDate = (value: string | null) =>
  value === null || (value.length === 10 && isRealDate(value));

function problemWithKey(key: string, otherKeys: string[]): string | null {
  if (!KEY.test(key)) return 'Lowercase letters, numbers and hyphens only.';
  return otherKeys.includes(key) ? 'Another source already uses this name.' : null;
}

/** Báo sớm ngay trong biểu mẫu. Máy chủ vẫn kiểm tra lại toàn bộ khi lưu. */
export function findProblems(reference: Reference, otherKeys: string[]): ReferenceProblems {
  const { key, title, url, publishedDate, accessedDate } = reference;
  const problems: Partial<Record<keyof Reference, string | null>> = {
    title: title === '' ? 'A title is required.' : null,
    key: problemWithKey(key, otherKeys),
    url:
      url !== null && !isWebAddress(url) ? 'The link must start with https:// or http://.' : null,
    publishedDate: isRealDate(publishedDate) ? null : "The date format isn't right.",
    accessedDate: isFullDate(accessedDate) ? null : 'A full date is required.',
  };
  return Object.fromEntries(Object.entries(problems).filter(([, problem]) => problem !== null));
}
