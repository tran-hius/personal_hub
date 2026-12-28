import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { tableOfContents } from '../src/features/markdown/headings.ts';
import { MarkdownView } from '../src/features/markdown/markdown-view.tsx';
import { readNextOf } from '../src/features/site/site-data.server.ts';
import { sampleSnapshot } from './support/snapshot.ts';

const OWN_IMAGE = `https://res.cloudinary.com/hieu/image/upload/v1/personal-hub/${'a'.repeat(24)}.png`;
const show = (content: string) => {
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(<MarkdownView content={content} />);
  return root;
};
afterEach(cleanup);

describe('các khối riêng của bài', () => {
  test.each([
    ['tên mặc định', '> [!TIP]\n> Content', 'Tip', 'Content'],
    ['tên riêng', '> [!WARNING] Coi chừng\n> Con**tent**', 'Coi chừng', 'Content'],
    ['chữ định dạng ngay dòng đầu', '> [!NOTE] Đây là **chữ đậm**', 'Note', 'Đây là chữ đậm'],
  ])('hộp ghi chú: %s', (_name, content, title, body) => {
    const callout = show(content).querySelector('aside');
    expect(callout?.querySelector('.callout-title')?.textContent.trim()).toBe(title);
    expect(callout?.lastElementChild?.textContent.trim()).toBe(body);
  });

  test('trích dẫn thường vẫn là trích dẫn', () => {
    expect(show('> Một câu [!TIP] ở giữa').querySelector('aside')).toBeNull();
  });

  test('thẻ so sánh và ảnh có chú thích', () => {
    const cards = show('> [!CARDS]\n> - **Một** a\n> - **Hai** b').querySelectorAll(
      '.article-cards li',
    );
    expect([...cards].map((card) => card.textContent)).toEqual(['Một a', 'Hai b']);
    const figure = show(`![mô tả](${OWN_IMAGE} "Chú thích <b>")`).querySelector('figure');
    expect(figure?.querySelector('img')?.alt).toBe('mô tả');
    expect(figure?.querySelector('figcaption')?.textContent).toBe('Chú thích <b>');
  });

  test('bấm Chép thì lấy đúng nội dung của khối đó', async () => {
    const user = userEvent.setup();
    render(
      <MarkdownView content={'```js\nmột\n```\n\n```prompt Tóm tắt\nTóm tắt giúp mình\n```'} />,
    );
    expect(screen.getByText('Tóm tắt')).toBeTruthy();
    const [, second] = screen.getAllByRole('button', { name: 'Copy' });
    if (!second) throw new Error('thiếu nút');
    await user.click(second);
    await screen.findByText('Copied');
    expect(await navigator.clipboard.readText()).toBe('Tóm tắt giúp mình');
  });
});

test('mục lục khớp với id trong bài, kể cả khi hai tiêu đề trùng nhau', () => {
  const content = '# Lớn\n\n## Cài đặt\n\n### Bước **một**\n\n## Cài đặt\n\n#### Nhỏ';
  const items = tableOfContents(content);
  expect(items.map(({ id, isSub }) => [id, isSub])).toEqual([
    ['section-cai-dat', false],
    ['section-buoc-mot', true],
    ['section-cai-dat-2', false],
  ]);
  const page = show(content);
  for (const { id, text } of items) expect(page.querySelector(`#${id}`)?.textContent).toBe(text);
});

test('bài đọc tiếp có chung chủ đề và không gồm chính nó', () => {
  for (const article of sampleSnapshot.articles) {
    const own = article.topics.map(({ slug }) => slug);
    const { related } = readNextOf(sampleSnapshot, article);
    expect(related.map(({ slug }) => slug)).not.toContain(article.slug);
    for (const { topics } of related)
      expect(topics.some(({ slug }) => own.includes(slug))).toBe(true);
  }
});
