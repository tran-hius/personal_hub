import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ArticleHtml } from '../src/features/markdown/article-html.tsx';
import { ArticleList } from '../src/features/site/article-list.tsx';
import { SeriesNavigation } from '../src/features/site/series-navigation.tsx';
import { SiteHeader } from '../src/features/site/site-header.tsx';
import { cardsOf, seriesPlaceOf } from '../src/features/site/site-data.server.ts';
import { sampleSnapshot } from './support/snapshot.ts';

afterEach(cleanup);

vi.mock('../src/features/markdown/mermaid-renderer.ts', () => ({
  DiagramError: class extends Error {},
  renderMermaid: (source: string) => Promise.resolve(`blob:${source}`),
}));

function show(page: ReactNode) {
  const router = createMemoryRouter([{ path: '*', element: page }]);
  render(<RouterProvider router={router} />);
}
const hrefs = () => screen.getAllByRole('link').map((link) => link.getAttribute('href'));

test('mỗi bài trong danh sách có tiêu đề, ngày, thời gian đọc và link chủ đề', () => {
  show(<ArticleList articles={cardsOf(sampleSnapshot, 'project')} />);
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
    'Website này được làm thế nào',
  );
  expect(screen.getByText('10 Dec 2026')).toBeTruthy();
  expect(screen.getByText('2 min read')).toBeTruthy();
  expect(hrefs()).toEqual([
    '/posts/website-nay-duoc-lam-the-nao',
    '/topics/hoc-may',
    '/topics/cong-cu-ai',
  ]);
});

test('menu luôn đủ mục, trên thanh ngang và sau nút Menu của màn hình hẹp', async () => {
  show(<SiteHeader />);
  const pages = ['/posts', '/notes', '/projects', '/topics', '/series', '/about'];
  expect(hrefs()).toEqual(['/', ...pages]);

  // jsdom chưa có popover. Trình duyệt thật tự mở, đóng theo `popovertarget`.
  const menu = document.querySelector<HTMLElement>('#site-menu');
  if (!menu) throw new Error('thiếu menu');
  const inMenu = within(menu).getAllByRole('link', { hidden: true });
  expect(inMenu.map((link) => link.getAttribute('href'))).toEqual(pages);
  const hidePopover = vi.fn();
  menu.hidePopover = hidePopover;
  const open = screen.getByRole('button', { name: 'Open menu' });
  expect([open.getAttribute('popovertarget'), menu.getAttribute('popover')]).toEqual([
    'site-menu',
    'auto',
  ]);
  await userEvent.click(within(menu).getByText('Topics'));
  expect(hidePopover).toHaveBeenCalledOnce();
});

test('bài giữa chuỗi có link bài trước và bài sau', () => {
  const place = seriesPlaceOf(sampleSnapshot, 'gradient-descent');
  if (!place) throw new Error('thiếu chuỗi');
  show(<SeriesNavigation place={place} />);
  expect(hrefs()).toEqual([
    '/posts/duong-di-cua-mot-no-ron',
    '/posts/website-nay-duoc-lam-the-nao',
  ]);
});

test('sơ đồ trong HTML tạo sẵn được vẽ khi mở trang, phần còn lại giữ nguyên', async () => {
  const html = '<p>trước</p><pre data-diagram="">flowchart LR</pre><p>sau</p>';
  // `StrictMode` chạy effect hai lần, giống `pnpm dev`.
  const { container } = render(
    <StrictMode>
      <ArticleHtml html={html} />
    </StrictMode>,
  );
  const image = await screen.findByRole('img');
  expect(image.getAttribute('src')).toBe('blob:flowchart LR');
  expect(container.querySelector('pre')).toBeNull();
  expect(container.textContent).toBe('trướcsau');
});

describe('AC-34: gửi lượt xem', () => {
  const post = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
  beforeEach(() => {
    vi.resetModules();
    post.mockClear();
    localStorage.clear();
    vi.stubGlobal('fetch', post);
  });
  const load = async () => ({
    ...(await import('../src/features/stats/record-view.ts')),
    ...(await import('../src/services/owner-device.ts')),
  });
  const from = (address: string) => vi.spyOn(document, 'referrer', 'get').mockReturnValue(address);
  const sent = () =>
    post.mock.calls.map((call) => {
      const [path, init] = call as unknown as [string, { body: string }];
      return [path, (JSON.parse(init.body) as { referrer: string | null }).referrer];
    });

  test('mỗi bài một lần mỗi ngày, chỉ bài đầu tiên có nơi giới thiệu và chỉ gồm tên miền', async () => {
    from('https://www.google.com/search?q=bi+mat');
    const { recordView } = await load();
    recordView('a');
    recordView('a');
    recordView('b');
    expect(sent()).toEqual([
      ['/api/public/articles/a/views', 'www.google.com'],
      ['/api/public/articles/b/views', null],
    ]);
  });

  test('sang ngày mới thì đếm lại', async () => {
    from('');
    const { recordView } = await load();
    vi.useFakeTimers({ now: new Date('2026-12-27T16:59:00.000Z') });
    recordView('a');
    vi.setSystemTime(new Date('2026-12-27T17:01:00.000Z'));
    recordView('a');
    vi.useRealTimers();
    expect(post).toHaveBeenCalledTimes(2);
  });

  test('đi từ chính trang này, hay từ địa chỉ lạ, thì không ghi nơi giới thiệu', async () => {
    for (const address of [`${location.origin}/posts`, 'http://[::1]/', 'android-app://x']) {
      vi.resetModules();
      localStorage.clear();
      from(address);
      (await load()).recordView('a');
    }
    expect(sent().map(([, referrer]) => referrer)).toEqual([null, null, null]);
  });

  test('máy của chủ trang không tính, đăng xuất rồi thì tính', async () => {
    const { recordView, ownerDevice } = await load();
    ownerDevice.remember();
    recordView('a');
    expect(post).not.toHaveBeenCalled();
    ownerDevice.forget();
    recordView('a');
    await waitFor(() => {
      expect(post).toHaveBeenCalledOnce();
    });
  });

  test('trình duyệt chặn bộ nhớ thì vẫn gửi được và không báo lỗi', async () => {
    const { recordView } = await load();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('chặn');
    });
    recordView('a');
    expect(post).toHaveBeenCalledOnce();
    vi.restoreAllMocks();
  });
});
