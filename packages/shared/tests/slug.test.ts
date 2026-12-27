import { expect, test } from 'vitest';
import { slugSchema, toSlug } from '../src/index.ts';

test.each([
  ['Đường đi của một nơ-ron', 'duong-di-cua-mot-no-ron'],
  ['Hiểu về "Attention" (phần 2)', 'hieu-ve-attention-phan-2'],
  ['  --C++ & Rust!  ', 'c-rust'],
  ['Hie\u0302\u0301u', 'hieu'],
  ['???', ''],
  ['日本', ''],
])('%s thành "%s"', (title, slug) => {
  expect(toSlug(title, 100)).toBe(slug);
});

test('cắt đúng độ dài và không để thừa gạch ngang ở cuối', () => {
  expect(toSlug('abc def', 4)).toBe('abc');
  expect(slugSchema.safeParse(toSlug('Ầ '.repeat(300), 120)).success).toBe(true);
});
