import { expect, test } from 'vitest';
import { postsByMonth } from '../src/features/dashboard/posts-by-month.ts';
import { articleOf } from './support/article.ts';

test('bài đăng xếp theo tháng ở Việt Nam, đủ 12 tháng kể cả tháng không có bài', () => {
  const days = ['2025-12-20T00:00:00.000Z', '2026-01-31T18:00:00.000Z', '2026-12-01T03:00:00.000Z'];
  const articles = days.map((publishedAt) => articleOf({ publishedAt }));
  const columns = postsByMonth([...articles, articleOf({})], new Date('2026-12-27T02:00:00.000Z'));
  expect(columns).toHaveLength(12);
  expect(columns.filter(({ value }) => value > 0).map(({ key, value }) => [key, value])).toEqual([
    ['2026-02', 1],
    ['2026-12', 1],
  ]);
  expect(columns.at(-1)?.name).toBe('December 2026');
});
