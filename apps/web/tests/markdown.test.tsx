import type { Reference } from '@personal-hub/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { isOwnImage } from '../src/features/markdown/article-elements.tsx';
import { MarkdownView } from '../src/features/markdown/markdown-view.tsx';
import { renderMermaid } from '../src/features/markdown/mermaid-renderer.ts';

const ID = 'dQw4w9WgXcQ';
const OWN_IMAGE = `https://res.cloudinary.com/hieu/image/upload/v1/personal-hub/${'a'.repeat(24)}.png`;
const reference = (key: string, change: Partial<Reference> = {}): Reference => ({
  key,
  type: 'web',
  title: `Sources ${key}`,
  authors: null,
  url: null,
  publisher: null,
  publishedDate: null,
  accessedDate: null,
  note: null,
  ...change,
});
const html = (content: string, references: Reference[] = []) =>
  renderToStaticMarkup(<MarkdownView content={content} references={references} />);

test('đủ mọi cú pháp của FR-16', () => {
  const result = html(
    [
      '## Tiêu đề',
      '**đậm** và *nghiêng*, `code`, [link](https://a.vn)',
      '1. một\n   - lồng',
      '> trích',
      '---',
      '| a | b |\n| - | - |\n| 1 | 2 |',
      '```js\nconst a = "b";\n```',
      `![ảnh](${OWN_IMAGE})`,
    ].join('\n\n'),
  );
  for (const tag of [
    'h2',
    'strong',
    'em',
    'code',
    'ol',
    'ul',
    'blockquote',
    'hr',
    'td',
    'pre',
    'img',
  ])
    expect(result).toContain(`<${tag}`);
  expect(result).toContain('hljs-keyword');
  expect(result).toContain('rel="noopener noreferrer"');
});

test('ảnh của trang phải khớp tới hết địa chỉ', () => {
  expect(isOwnImage(OWN_IMAGE)).toBe(true);
  const folder = OWN_IMAGE.replace('.png', '');
  for (const url of [`${folder}/chu-tuy-y.png`, `${OWN_IMAGE}?d=chu`, `${OWN_IMAGE}#chu`])
    expect(isOwnImage(url)).toBe(false);
});

describe('mã độc', () => {
  test.each([
    ['thẻ script', '<script>alert(1)</script>'],
    ['thuộc tính sự kiện', '<img src=x onerror=alert(1)>'],
    ['link javascript', '[x](javascript:alert(1))'],
    ['link javascript viết lệch', '[x](JaVaScRiPt&#58;alert(1))'],
    ['link data', '[x](data:text/html,<script>alert(1)</script>)'],
    ['ảnh từ nơi lạ', '![x](https://theo-doi.vn/a.png)'],
    ['ảnh javascript', '![x](javascript:alert(1))'],
    ['iframe', '<iframe src="https://la.vn"></iframe>'],
    ['tự chế trình phát', '<figure data-video-id="x"></figure>'],
    ['KaTeX tải tài nguyên ngoài', '$\\includegraphics{https://la.vn/a.png}$'],
    ['KaTeX tạo link', '$\\href{javascript:alert(1)}{x}$'],
    ['KaTeX chèn HTML', '$\\htmlData{x=1}{y}$'],
  ])('%s không để lại gì chạy được', (_name, content) => {
    const container = document.createElement('div');
    container.innerHTML = html(content);
    expect(container.querySelector('script, iframe, object, embed, form, style')).toBeNull();
    for (const element of container.querySelectorAll('*')) {
      for (const { name, value } of element.attributes) {
        expect(name).not.toMatch(/^on/);
        if (['href', 'src'].includes(name)) expect(value).toMatch(/^(#|https:\/\/a\.vn)/);
      }
    }
  });
});

test('công thức viết sai chỉ báo lỗi tại chỗ', () => {
  const result = html('trước $\\khongco{$ sau\n\n$$\nx^2\n$$');
  expect(result).toContain('trước');
  expect(result).toContain('katex-error');
  expect(result).toContain('katex-display');
});

describe('trích dẫn', () => {
  test('đánh số theo thứ tự xuất hiện, nguồn chưa dùng nằm cuối, dùng lại thì cùng một số', () => {
    const references = ['c', 'a', 'b'].map((key) => reference(key));
    const container = document.createElement('div');
    container.innerHTML = html('Một [@a], hai [@b], lại [@a].', references);
    const marks = [...container.querySelectorAll('cite a')];
    expect(marks.map((mark) => [mark.textContent, mark.getAttribute('href')])).toEqual([
      ['[1]', '#source-a'],
      ['[2]', '#source-b'],
      ['[1]', '#source-a'],
    ]);
    const items = [...container.querySelectorAll('section li')];
    expect(items.map(({ id }) => id)).toEqual(['source-a', 'source-b', 'source-c']);
  });

  test('trong code, có dấu gạch chéo ngược, hay là chữ của link thì giữ nguyên', () => {
    const result = html('`[@a]` \\[@a] [@a](https://a.vn) rồi [@a]', [reference('a')]);
    expect(result.match(/<cite/g)).toHaveLength(1);
    expect(result).toContain('<code>[@a]</code> [@a] ');
  });

  test('trong bảng, chân trang và chữ đậm vẫn là trích dẫn', () => {
    const content = '| x |\n| - |\n| [@a] |\n\n**[@a]** b@c.vn[^1]\n\n[^1]: xem [@a]';
    expect(html(content, [reference('a')]).match(/<cite/g)).toHaveLength(3);
  });

  test('tên sai thì hiện rõ ngay trong xem trước', () => {
    expect(html('x [@sai]')).toContain('[@sai?]');
  });

  test('nguồn hiện đủ thông tin và mở được link gốc', () => {
    const full = reference('a', {
      url: 'https://a.vn/bai',
      authors: 'Nguyễn A',
      publishedDate: '2026',
      accessedDate: '2026-12-27',
    });
    const result = html('[@a]', [full]);
    expect(result).toContain('href="https://a.vn/bai"');
    expect(result).toContain('Nguyễn A, 2026. Accessed 2026-12-27');
  });
});

describe('YouTube', () => {
  test('link đứng riêng dòng thành trình phát, chữ xung quanh còn đủ', () => {
    const result = html(`Dòng trên\nhttps://youtu.be/${ID}\ndòng dưới`);
    expect(result).toContain(`src="https://www.youtube-nocookie.com/embed/${ID}"`);
    expect(result).toContain('Watch on YouTube');
    expect(result).toMatch(/<p>Dòng trên<\/p>.*<p>dòng dưới<\/p>/s);
  });

  test('link giữa câu hoặc giả dạng chỉ là link thường', () => {
    const fake = `https://youtube.com.vi-du.net/watch?v=${ID}`;
    const result = html(`Xem https://youtu.be/${ID} nhé\n\n${fake}`);
    expect(result).not.toContain('<iframe');
    expect(result).toContain(`href="${fake}"`);
  });
});

test('link tới chân trang trỏ đúng chỗ', () => {
  const container = document.createElement('div');
  container.innerHTML = html('chữ[^1]\n\n[^1]: ghi chú');
  const href = container.querySelector('sup a')?.getAttribute('href') ?? '';
  expect(container.querySelector(href)).not.toBeNull();
});

test('công thức viết gọn trên một dòng riêng được đứng riêng, nằm trong câu thì vẫn nằm trong câu', () => {
  expect(html('$$a^2$$')).toContain('katex-display');
  expect(html('Ta có $$a^2$$ và $b$')).not.toContain('katex-display');
  expect(html('$b$')).not.toContain('katex-display');
});

test('link không ghi giao thức vẫn là link ra ngoài', () => {
  expect(html('[x](//la.vn)')).toContain('rel="noopener noreferrer"');
});

/** Chuỗi lồng nhau hàng nghìn tầng làm tràn phần tô màu code. */
const NESTED_TOO_DEEP = `\`\`\`js\n${'`${'.repeat(3000)}\n\`\`\``;

describe('nội dung làm bộ hiển thị ném lỗi', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  test('chỉ báo ở phần xem trước, sửa xong thì hiện lại', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { rerender } = render(<MarkdownView content={NESTED_TOO_DEEP} />);
    screen.getByText(/can't be shown/);
    rerender(<MarkdownView content="đã sửa" />);
    screen.getByText('đã sửa');
  });
});

test.each([
  ['ảnh của nút', 'flowchart LR\n  A@{ img: "https://la.vn/a.png" }'],
  ['ảnh viết lách', 'flowchart LR\n  A@{ "\\x69mg": "https://la.vn/a.png" }'],
  ['hình nền', 'classDiagram\n  class A\n  style A fill:URL (https://la.vn)'],
  ['hình nền viết lách', 'flowchart LR\n  A\n  classDef b fill:u\\72l(https://la.vn)'],
  ['image-set', 'flowchart LR\n  A\n  style A background:image-set("https://la.vn/a.png" 1x)'],
])('sơ đồ không tải được gì từ nơi khác: %s', async (_name, source) => {
  await expect(renderMermaid(source)).rejects.toThrow('images from other sites');
});
