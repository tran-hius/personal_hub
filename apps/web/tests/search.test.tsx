import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  createSearchIndex,
  searchArticles,
  type SearchEntry,
} from '../src/features/search/search-articles.ts';
import { toSearchEntries } from '../src/features/search/search-entries.server.ts';
import SearchPage from '../src/pages/public/search.tsx';
import { sampleSnapshot } from './support/snapshot.ts';

afterEach(cleanup);

const entry = (change: Partial<SearchEntry>): SearchEntry => ({
  slug: 'bai',
  type: 'post',
  title: 'Post',
  excerpt: 'Mô tả',
  topics: [],
  text: '',
  ...change,
});
const find = (entries: SearchEntry[], typed: string) =>
  searchArticles(createSearchIndex(entries), typed);
const titles = (entries: SearchEntry[], typed: string) =>
  find(entries, typed).map((result) => result.entry.title);

describe('tìm bài', () => {
  test('không phân biệt dấu và chữ hoa, cần đủ mọi từ, khớp tiêu đề đứng trước', () => {
    const entries = [
      entry({ title: 'Khác', text: 'nhắc tới Gradient Descent một lần' }),
      entry({ title: 'Đường đi của GRADIENT descent' }),
      entry({ title: 'Gradient thôi' }),
    ];
    expect(titles(entries, 'gradient descent')).toEqual(['Đường đi của GRADIENT descent', 'Khác']);
    expect(titles(entries, 'duong DI')).toEqual(['Đường đi của GRADIENT descent']);
    expect(titles(entries, '   ')).toEqual([]);
    expect(titles(entries, 'không có')).toEqual([]);
  });

  test('từ ngắn chỉ khớp ở đầu từ: "AI" không khớp với "bài"', () => {
    const entries = [entry({ title: 'Bài về hoa mai' }), entry({ title: 'Học AI mỗi ngày' })];
    expect(titles(entries, 'ai')).toEqual(['Học AI mỗi ngày']);
    expect(titles([entry({ title: 'TensorFlow' })], 'flow')).toEqual(['TensorFlow']);
  });

  test('tìm theo tên chủ đề', () => {
    expect(titles([entry({ title: 'A', topics: ['Công cụ AI'] })], 'cong cu')).toEqual(['A']);
  });

  test('đoạn trích nằm quanh chỗ khớp, tô đúng chữ có dấu trong bài', () => {
    const text = `${'đầu bài rất dài '.repeat(30)}Hàm kích hoạt là gì ${'và cứ thế '.repeat(40)}`;
    const [result] = find([entry({ text })], 'kich hoat');
    const snippet = result?.snippet ?? [];
    expect(snippet.filter(({ isMatch }) => isMatch).map((part) => part.text)).toEqual([
      'kích',
      'hoạt',
    ]);
    const joined = snippet.map((part) => part.text).join('');
    expect(joined).toMatch(/^… /);
    expect(joined).toMatch(/ …$/);
    expect(joined.length).toBeLessThan(220);
  });

  test('chữ viết bằng dấu rời vẫn tô đúng chỗ', () => {
    const text = 'Tiếng Việt có dấu'.normalize('NFD');
    const [result] = find([entry({ text })], 'viet');
    expect(result?.snippet.map((part) => part.text)).toEqual(['Tiếng ', 'Việt', ' có dấu']);
  });

  test('từ nằm trong một link dài vẫn hiện ra trong đoạn trích', () => {
    const text = `${'mở bài '.repeat(20)}https://vi-du.vn/${'x'.repeat(100)}gradient${'y'.repeat(300)}`;
    const [result] = find([entry({ text })], 'gradient');
    expect(result?.snippet.some(({ isMatch }) => isMatch)).toBe(true);
    const [other] = find([entry({ excerpt: 'học máy'.normalize('NFD') })], 'may');
    expect(other?.snippet.map((part) => part.text)).toEqual(['học ', 'máy']);
  });

  test('bài không đọc được vẫn tìm được theo tiêu đề', () => {
    const entries = toSearchEntries(sampleSnapshot.articles);
    expect(entries.find(({ slug }) => slug === 'long-nhau-qua-sau')?.text).toBe('');
    expect(titles(entries, 'long nhau')).toEqual(['Bài lồng nhau quá sâu']);
    expect(titles(entries, 'flowchart')).toEqual([]);
  });
});

function renderSearch(path: string) {
  const router = createMemoryRouter([{ path: '/search', element: <SearchPage /> }], {
    initialEntries: [path],
  });
  render(<RouterProvider router={router} />);
  return router;
}

describe('trang tìm kiếm', () => {
  const user = userEvent.setup();

  test('AC-37: gõ không dấu ra bài, từ khóa nằm trên địa chỉ để chia sẻ được', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(Response.json(toSearchEntries(sampleSnapshot.articles))),
    );
    const router = renderSearch('/search');
    await user.type(screen.getByRole('searchbox'), 'duong di');
    const link = await screen.findByRole('link', { name: /Đường đi của một nơ-ron/ });
    expect(link.getAttribute('href')).toBe('/posts/duong-di-cua-mot-no-ron');
    expect(screen.getByRole('status').textContent).toBe('1 post found');
    expect(router.state.location.search).toBe('?q=duong+di');
  });

  test('không tải được danh sách thì cho thử lại', async () => {
    const fetching = vi.fn().mockResolvedValueOnce(new Response(null, { status: 500 }));
    fetching.mockImplementation(() =>
      Promise.resolve(Response.json(toSearchEntries(sampleSnapshot.articles))),
    );
    vi.stubGlobal('fetch', fetching);
    renderSearch('/search?q=gradient');
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('1 post found')).toBeTruthy();
  });
});
