import { expect, test } from 'vitest';
import { fitTitle } from '../src/features/media/fit-title.ts';

/** Giả sử mỗi ký tự rộng bằng nửa cỡ chữ. */
const measure = (text: string, size: number) => (text.length * size) / 2;
const fit = (title: string) => fitTitle(title, { width: 900, maxLines: 4, measure });

test('tiêu đề ngắn dùng chữ to nhất trên một dòng', () => {
  expect(fit('RAG là gì')).toEqual({ size: 84, lines: ['RAG là gì'] });
});

test('tiêu đề dài thì xuống dòng ở khoảng trắng và nhỏ dần cho vừa', () => {
  const title = 'chữ '.repeat(35).trim();
  const { size, lines } = fit(title);
  expect(size).toBeLessThan(84);
  expect(lines.length).toBeLessThanOrEqual(4);
  expect(lines.join(' ')).toBe(title);
  for (const line of lines) expect(measure(line, size)).toBeLessThanOrEqual(900);
});

test('dài quá mức chữ nhỏ nhất thì cắt bớt và có dấu ba chấm', () => {
  const { size, lines } = fit('chữ '.repeat(100));
  expect(size).toBe(48);
  expect(lines).toHaveLength(4);
  expect(lines[3]).toMatch(/…$/);
});

test('một chữ dài hơn cả dòng vẫn không tràn ra ngoài', () => {
  const { size, lines } = fit('a'.repeat(200));
  for (const line of lines) expect(measure(line, size)).toBeLessThanOrEqual(900);
});
