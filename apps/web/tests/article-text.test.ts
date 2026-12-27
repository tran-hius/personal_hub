import type { Reference } from '@personal-hub/shared';
import { describe, expect, test } from 'vitest';
import { matches } from '../src/features/command/match-command.ts';
import { toFields } from '../src/features/editor/article-fields.ts';
import { diffLines } from '../src/features/editor/line-diff.ts';
import { parseMarkdownFile, toMarkdownFile } from '../src/features/editor/markdown-file.ts';
import { reviewArticle } from '../src/features/editor/review-article.ts';
import { articleOf } from './support/article.ts';

const reference: Reference = {
  key: 'nguon',
  type: 'paper',
  title: 'Nguồn: "có ngoặc"',
  authors: 'A',
  url: 'https://a.vn',
  publisher: null,
  publishedDate: '2026-12',
  accessedDate: null,
  note: null,
};

describe('file .md', () => {
  test('tải về rồi nhập lại thì không mất gì', () => {
    const text = {
      title: 'Tên: có "ngoặc" và --- gạch',
      excerpt: 'Mô tả',
      content: '## Mục\n\n---\n\nnội dung [@nguon]',
      references: [reference],
    };
    expect(parseMarkdownFile(toMarkdownFile(text))).toEqual(text);
  });

  test('đọc được file của công cụ khác, và file không có phần đầu', () => {
    const obsidian =
      "---\r\ntitle: Bài của tôi\r\ntags:\r\n  - ai\r\ndescription: 'ngắn'\r\n---\r\n# Giữ\r\nabc";
    expect(parseMarkdownFile(obsidian)).toEqual({
      title: 'Bài của tôi',
      excerpt: 'ngắn',
      content: '# Giữ\nabc',
      references: [],
    });
    expect(parseMarkdownFile('# Tên bài\n\nabc')).toMatchObject({
      title: 'Tên bài',
      content: 'abc',
    });
    expect(parseMarkdownFile('chỉ có chữ')).toMatchObject({ title: '', content: 'chỉ có chữ' });
  });

  test('bài bắt đầu bằng đường kẻ, và ký tự xuống dòng hiếm gặp', () => {
    const ruled = '---\n\nđoạn một\n\n---\n\nđoạn hai';
    expect(parseMarkdownFile(ruled).content).toBe(ruled);
    const odd = { title: 'a\u2028b', excerpt: '', content: '    code\n\nx', references: [] };
    expect(parseMarkdownFile(toMarkdownFile(odd))).toEqual(odd);
  });

  test('nguồn sai dạng trong file bị bỏ qua, không làm hỏng bài', () => {
    const bad = [
      reference,
      reference,
      { key: 'x' },
      null,
      5,
      { ...reference, key: 'b', url: 'javascript:1' },
      { ...reference, key: 'c', type: 'constructor' },
    ];
    const file = `---\ntitle: a\nreferences: ${JSON.stringify(bad)}\n---\nb`;
    expect(parseMarkdownFile(file).references).toEqual([
      reference,
      { ...reference, key: 'c', type: 'manual' },
    ]);
  });
});

describe('so sánh hai bản', () => {
  const show = (before: string, after: string) =>
    diffLines(before, after).map(
      ({ kind, text }) => ({ same: ' ', added: '+', removed: '-' })[kind] + text,
    );

  test.each([
    ['giống hệt', 'a\nb', 'a\nb', [' a', ' b']],
    ['sửa một dòng', 'a\nb\nc', 'a\nx\nc', [' a', '-b', '+x', ' c']],
    ['thêm ở giữa', 'a\nc', 'a\nb\nc', [' a', '+b', ' c']],
    ['bớt ở cuối', 'a\nb\nc', 'a', [' a', '-b', '-c']],
    ['từ bài trống', '', 'a', ['-', '+a']],
    ['xen kẽ', 'a\nb\nc\nd', 'b\nx\nd\ne', ['-a', ' b', '-c', '+x', ' d', '+e']],
  ])('%s', (_name, before, after, expected) => {
    expect(show(before, after)).toEqual(expected);
  });

  test('ghép lại đúng cả hai bản, với nội dung bất kỳ', () => {
    let seed = 7;
    const random = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
    const text = () => Array.from({ length: random(12) }, () => 'abcd'[random(4)]).join('\n');
    for (let round = 0; round < 300; round++) {
      const [before, after] = [text(), text()];
      const lines = diffLines(before, after);
      const without = (kind: string) =>
        lines
          .filter((line) => line.kind !== kind)
          .map((line) => line.text)
          .join('\n');
      expect([without('added'), without('removed')]).toEqual([before, after]);
    }
  });

  test('bài rất dài và khác hẳn nhau vẫn trả lời ngay', () => {
    const long = (prefix: string) =>
      Array.from({ length: 20_000 }, (_, index) => prefix + index).join('\n');
    expect(diffLines(long('a'), long('b'))).toHaveLength(40_000);
  });
});

test('tiêu đề cấp một lặp lại tên bài thì bỏ, tiêu đề khác tên bài thì giữ', () => {
  const read = (heading: string) =>
    parseMarkdownFile(`---\ntitle: "Tên"\n---\n\n# ${heading}\n\nChữ`);
  expect(read('Tên')).toMatchObject({ title: 'Tên', content: 'Chữ' });
  expect(read('Phần một')).toMatchObject({ title: 'Tên', content: '# Phần một\n\nChữ' });
});

describe('kiểm tra trước khi đăng', () => {
  const review = (change: Parameters<typeof articleOf>[0]) =>
    reviewArticle(toFields(articleOf(change))).items;

  test('chỉ rõ chỗ phải sửa', () => {
    const errors = review({ title: '', content: '[@la] ![](https://la.vn/a.png)' })
      .filter(({ level }) => level === 'error')
      .map(({ text }) => text);
    expect(errors).toEqual([
      'The title is missing.',
      '1 citation without a matching source.',
      '1 image not in your image library.',
    ]);
  });

  test('báo trước những lỗi mà máy chủ sẽ từ chối', () => {
    const texts = (change: Parameters<typeof articleOf>[0]) =>
      review(change).map(({ text }) => text);
    expect(texts({ title: '你好', slug: 'nhap-1' })).toContain(
      "The title can't be turned into a slug. Enter one in the Details tab.",
    );
    expect(texts({ content: '>'.repeat(20_000) })).toContain(
      'The content has too many nested marks to read.',
    );
  });

  test('bài đủ mọi thứ thì không còn gì phải nhắc', () => {
    const cover = { id: 'a'.repeat(24), url: 'https://a.vn', alt: '', width: 1, height: 1 };
    const levels = review({
      title: 'Gradient descent giải thích bằng ngọn đồi',
      excerpt: 'Vì sao đi xuống dốc từng bước nhỏ lại tìm được chỗ thấp nhất của hàm mất mát.',
      content: 'Nội dung [@nguon]',
      references: [reference],
      cover,
    }).map(({ level }) => level);
    expect(levels).toEqual(['good', 'good']);
  });
});

test.each([
  ['gradient ngon doi', true],
  ['DOI', true],
  ['đồi descent', true],
  ['', true],
  ['ngọn núi', false],
])('mở nhanh: gõ "%s"', (typed, expected) => {
  expect(matches('Gradient descent và ngọn đồi', typed)).toBe(expected);
});
