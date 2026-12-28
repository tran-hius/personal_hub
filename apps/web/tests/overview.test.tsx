import type { AdminTopic, ArticleListItem, TrashItem } from '@personal-hub/shared';
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AdminSidebar } from '../src/features/dashboard/admin-sidebar.tsx';
import { greetingAt } from '../src/features/dashboard/greeting.ts';
import OverviewPage from '../src/pages/admin/overview.tsx';
import { articleOf } from './support/article.ts';
import { failure, fakeApi, ok } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';
import { VisibleObserver } from './support/visible-observer.ts';

const NOW = '2026-12-27T02:00:00.000Z';
const topic: AdminTopic = {
  id: 'a'.repeat(24),
  name: 'Học máy',
  slug: 'hoc-may',
  position: 0,
  articleCount: 2,
};
const trashed: TrashItem = {
  id: 'b'.repeat(24),
  type: 'post',
  title: 'Bài bỏ đi',
  version: 2,
  deletedAt: NOW,
  purgeAt: '2026-12-27T12:00:00.000Z',
};
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', VisibleObserver);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = () => undefined;
      unobserve = () => undefined;
      disconnect = () => undefined;
    },
  );
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function serve(articles: ArticleListItem[], trash: TrashItem[] = []) {
  const page = { page: 1, pageSize: 20 };
  return fakeApi({
    'GET /api/admin/articles': ({ path }) => {
      const status = new URLSearchParams(path.split('?')[1]).get('status');
      const found = articles.filter((article) => !status || article.status === status);
      return ok(found, { ...page, total: found.length });
    },
    'GET /api/admin/topics': () => ok([topic]),
    'GET /api/admin/ideas': () => ok([]),
    'GET /api/admin/trash': () => ok(trash, { ...page, total: trash.length, serverTime: NOW }),
    'GET /api/admin/audit-logs': () => ok([], { ...page, total: 0 }),
    'GET /api/admin/stats': () => failure(500, 'INTERNAL_ERROR'),
    'GET /api/admin/site-build': () =>
      ok({
        state: 'up_to_date',
        contentVersion: 1,
        publishedVersion: 1,
        requestedAt: null,
        error: null,
      }),
  });
}

test('mỗi bài nằm đúng khung nháp hoặc đã đăng, và có số bài theo chủ đề', async () => {
  serve([
    articleOf({ title: 'Còn dở' }),
    articleOf({ id: 'c'.repeat(24), title: 'Xong rồi', status: 'published' }),
  ]);
  renderAdmin('/admin', <OverviewPage />);
  const cardOf = (title: string) => {
    const card = screen.getByRole('heading', { name: title }).closest<HTMLElement>('[role=region]');
    if (!card) throw new Error(`Không có khung ${title}`);
    return within(card);
  };
  await screen.findByText('Còn dở');
  cardOf('Drafts in progress').getByText('Còn dở');
  await cardOf('Published').findByText('Xong rồi');
  await cardOf('Posts by topic').findByRole('link', { name: /2 posts/ });
  expect(screen.queryByText('About to be deleted')).toBeNull();
});

test('có bài trong thùng rác thì báo còn bao lâu', async () => {
  serve([], [trashed]);
  renderAdmin('/admin', <OverviewPage />);
  await screen.findByText('Bài bỏ đi');
  screen.getByText(/10 hours left|9 hours 59 minutes left/);
  await screen.findByText(/No drafts/);
});

test('thanh bên hiện số bài, số chủ đề và số bài trong thùng rác', async () => {
  serve([articleOf(), articleOf()], [trashed]);
  renderAdmin('/admin', <AdminSidebar />);
  await screen.findByRole('link', { name: /Posts\s*2/ });
  await screen.findByRole('link', { name: /Topics\s*1/ });
  await screen.findByRole('link', { name: /Trash\s*1/ });
  await screen.findByText('Site is up to date');
});

test('màn hình thấp thì chỉ menu cuộn, tên trang và nút đăng xuất luôn ở yên', async () => {
  serve([]);
  renderAdmin('/admin', <AdminSidebar />);
  await screen.findByText('Site is up to date');
  const scrolling = screen
    .getByRole('navigation', { name: 'Admin' })
    .closest('[data-radix-scroll-area-viewport]');
  expect(scrolling?.contains(screen.getByRole('link', { name: 'Settings' }))).toBe(true);
  expect(scrolling?.contains(screen.getByRole('button', { name: 'Sign out' }))).toBe(false);
  expect(scrolling?.contains(screen.getByText('HieuTran.in'))).toBe(false);
});

test.each([
  [3, 'Good evening'],
  [4, 'Good morning'],
  [11, 'Good afternoon'],
  [14, 'Good afternoon'],
  [18, 'Good evening'],
])('lúc %i giờ thì %s', (hour, greeting) => {
  expect(greetingAt(hour)).toBe(greeting);
});
