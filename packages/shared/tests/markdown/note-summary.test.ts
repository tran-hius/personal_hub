import { expect, test } from 'vitest';
import { noteSummary } from '../../src/markdown/index.ts';

test.each([
  ['một câu', 'Hôm nay học được cách dùng `grep`.', 'Hôm nay học được cách dùng grep', ''],
  ['nhiều câu', 'Câu một. Câu hai dài hơn.', 'Câu một', 'Câu hai dài hơn.'],
  ['tiêu đề rồi tới chữ', '## Mẹo **nhỏ**\n\nDùng phím tắt.', 'Mẹo nhỏ', 'Dùng phím tắt.'],
  ['ảnh đứng trước', '![](https://a.vn/a.png)\n\nẢnh này đẹp', 'Ảnh này đẹp', ''],
  ['số có dấu chấm', 'Bản 3.5 nhanh hơn! Thử đi', 'Bản 3.5 nhanh hơn!', 'Thử đi'],
  ['chỉ có ảnh', '![](https://a.vn/a.png)', 'Note', ''],
  ['trống', '  \n', 'Note', ''],
])('%s', (_name, content, title, excerpt) => {
  expect(noteSummary(content)).toEqual({ title, excerpt });
});

test('dòng đầu dài thì cắt ở chỗ hết chữ, phần còn lại nằm trong mô tả', () => {
  const words = Array.from({ length: 200 }, (_, index) => `chữ${index}`).join(' ');
  const { title, excerpt } = noteSummary(words);
  expect(title.length).toBeLessThanOrEqual(80);
  expect(title).toMatch(/chữ\d+…$/);
  expect(excerpt.length).toBeLessThanOrEqual(300);
  const last = Number(/(\d+)…$/.exec(title)?.[1]);
  expect(excerpt.startsWith(`chữ${last + 1} `)).toBe(true);
});

test('một chữ dài không có khoảng trắng vẫn cắt được, không làm vỡ biểu tượng', () => {
  const { title } = noteSummary('😀'.repeat(100));
  expect(title.length).toBeLessThanOrEqual(80);
  expect(title.isWellFormed()).toBe(true);
});
