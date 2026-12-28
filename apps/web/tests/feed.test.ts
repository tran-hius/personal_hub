import { expect, test } from 'vitest';
import { feedOf } from '../src/features/site/feed.server.ts';
import { sampleSnapshot } from './support/snapshot.ts';

const parse = (xml: string) => new DOMParser().parseFromString(xml, 'application/xml');

test('AC-63: đọc được bằng bộ phân tích XML chuẩn, kể cả ký tự đặc biệt', () => {
  const [first] = sampleSnapshot.articles;
  if (!first) throw new Error('thiếu bài mẫu');
  const title = 'A & B <script> "ngoặc" ]]> \u0007';
  const page = parse(feedOf({ ...sampleSnapshot, articles: [{ ...first, title }] }));
  expect(page.querySelector('parsererror')).toBeNull();
  expect(page.querySelector('item > title')?.textContent).toBe('A & B <script> "ngoặc" ]]> ');
  expect(page.querySelector('item > link')?.textContent).toBe(
    `http://localhost:5173/posts/${first.slug}`,
  );
});

test('30 bài mới đăng nhất, gồm cả ghi chú, dù trang đang xếp kiểu khác', () => {
  const [first] = sampleSnapshot.articles;
  if (!first) throw new Error('thiếu bài mẫu');
  const articles = Array.from({ length: 40 }, (_, index) => ({
    ...first,
    slug: `bai-${index}`,
    type: index === 39 ? ('note' as const) : ('post' as const),
    excerpt: '',
    publishedAt: new Date(Date.UTC(2026, 10, 1 + index)).toISOString(),
  }));
  const items = [...parse(feedOf({ ...sampleSnapshot, articles })).querySelectorAll('item')];
  expect(items).toHaveLength(30);
  expect(items[0]?.querySelector('link')?.textContent).toMatch(/bai-39$/);
  expect(items[0]?.querySelector('pubDate')?.textContent).toBe('Thu, 10 Dec 2026 00:00:00 GMT');
  expect(items[0]?.querySelector('description')?.textContent).toBe(first.title);
});
