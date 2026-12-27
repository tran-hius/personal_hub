import type { AdminArticle } from '@personal-hub/shared';
import { expect, test } from 'vitest';
import { formatDuration } from '../src/components/format-date.ts';
import { toFields, toUpdateInput } from '../src/features/editor/article-fields.ts';
import { mergeAfterSave } from '../src/features/editor/field-changes.ts';
import { findProblems } from '../src/features/references/reference-rules.ts';
import { articleOf } from './support/article.ts';

const fields = (change: Partial<AdminArticle> = {}) => toFields(articleOf(change));

test('chỉ gửi trường đã sửa', () => {
  const saved = fields();
  expect(toUpdateInput(saved, saved)).toEqual({});
  expect(toUpdateInput(saved, { ...saved, title: 'mới', topicIds: ['a'] })).toEqual({
    title: 'mới',
    topicIds: ['a'],
  });
});

test('ảnh bìa gửi bằng mã, bỏ ảnh bìa gửi null', () => {
  const cover = { id: 'a'.repeat(24), url: 'https://a.vn', alt: '', width: 1, height: 1 };
  expect(toUpdateInput(fields(), fields({ cover }))).toEqual({ coverMediaId: cover.id });
  expect(toUpdateInput(fields({ cover }), fields())).toEqual({ coverMediaId: null });
});

test('phần gõ thêm trong lúc đang lưu không bị mất, slug do máy chủ tạo được nhận về', () => {
  const sent = fields({ title: 'Một', content: 'a', slug: 'nhap-1' });
  const current = { ...sent, content: 'a và gõ thêm' };
  const saved = fields({ title: 'Một', content: 'a', slug: 'mot' });
  expect(mergeAfterSave(sent, current, saved)).toEqual({
    ...saved,
    content: 'a và gõ thêm',
    slug: 'mot',
  });
});

const reference = {
  key: 'a',
  type: 'web' as const,
  title: 'A',
  authors: null,
  url: null,
  publisher: null,
  publishedDate: null,
  accessedDate: null,
  note: null,
};

test.each([
  ['đủ và đúng', { url: 'https://a.vn', publishedDate: '2026-12', accessedDate: '2026-12-27' }, []],
  ['thiếu tiêu đề', { title: '' }, ['title']],
  ['tên ngắn có dấu', { key: 'Sources' }, ['key']],
  ['tên ngắn đã có', { key: 'b' }, ['key']],
  ['link nguy hiểm', { url: 'javascript:alert(1)' }, ['url']],
  ['ngày không có thật', { publishedDate: '2026-02-30' }, ['publishedDate']],
  ['ngày truy cập thiếu ngày', { accessedDate: '2026-12' }, ['accessedDate']],
])('kiểm tra nguồn: %s', (_name, change, problems) => {
  expect(Object.keys(findProblems({ ...reference, ...change }, ['b']))).toEqual(problems);
});

test.each([
  [48 * 3_600_000, '48 hours'],
  [48 * 3_600_000 - 60_000, '47 hours 59 minutes'],
  [1_000, '1 minute'],
  [-5, '0 minutes'],
])('%i ms là %s', (milliseconds, text) => {
  expect(formatDuration(milliseconds)).toBe(text);
});
