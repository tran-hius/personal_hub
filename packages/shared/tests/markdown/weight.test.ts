import { expect, test } from 'vitest';
import { analyzeMarkdown, isHeavyMarkdown } from '../../src/markdown/index.ts';

test('bài bình thường và bảng lớn thì không bị coi là nặng', () => {
  const row = '| **a** | _b_ | `c_d` | [@nguon] |\n';
  expect(isHeavyMarkdown(`## Bài\n\n${'Chữ **đậm** và _nghiêng_. '.repeat(20)}`)).toBe(false);
  expect(isHeavyMarkdown(row.repeat(100))).toBe(false);
  expect(isHeavyMarkdown('> > Trích trong trích')).toBe(false);
});

test.each(['_a*'.repeat(600), `${'_a*'.repeat(300)}\n\n`.repeat(20), `${'> '.repeat(30)}a`])(
  'nhận ra nội dung làm treo bộ đọc: mẫu %#',
  (content) => {
    expect(isHeavyMarkdown(content)).toBe(true);
  },
);

test('nội dung nặng nhất mà vẫn được qua thì đọc xong nhanh', () => {
  const content = `${'_a*'.repeat(499)}\n\n`.repeat(8);
  expect(isHeavyMarkdown(content)).toBe(false);
  const startedAt = performance.now();
  analyzeMarkdown(content);
  expect(performance.now() - startedAt).toBeLessThan(3000);
});
