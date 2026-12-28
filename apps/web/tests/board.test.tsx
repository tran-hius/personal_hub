import type { ArticleListItem, Idea } from '@personal-hub/shared';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import BoardPage from '../src/pages/admin/board.tsx';
import { articleOf } from './support/article.ts';
import { failure, fakeApi, ok, type Call } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

const NOW = '2026-12-29T02:00:00.000Z';
const user = userEvent.setup();
const id = (letter: string) => letter.repeat(24);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Máy chủ giả giữ các bài và ý, đổi trạng thái như máy chủ thật. */
async function serve(articles: ArticleListItem[], ideas: Idea[] = []) {
  const change = (letter: string, body: unknown, next: Partial<ArticleListItem>) => {
    const index = articles.findIndex((article) => article.id === id(letter));
    const { version = 0 } = articles[index] ?? {};
    if ((body as { version: number }).version !== version)
      return failure(409, 'VERSION_CONFLICT', { currentVersion: version });
    const changed = { ...articles[index], ...next, version: version + 1 } as ArticleListItem;
    articles[index] = changed;
    return ok(changed);
  };
  const api = fakeApi({
    'GET /api/admin/articles': () =>
      ok(articles, { page: 1, pageSize: 100, total: articles.length }),
    'GET /api/admin/ideas': () => ok(ideas),
    [`POST /api/admin/ideas/${id('1')}/draft`]: () => {
      ideas.splice(0);
      const draft = articleOf({ id: id('2'), title: 'Ý hay' });
      articles.push(draft);
      return ok(draft);
    },
    ...Object.fromEntries(
      ['2', 'a'].flatMap((letter) => [
        [
          `POST /api/admin/articles/${id(letter)}/mark-ready`,
          ({ body }: Call) => change(letter, body, { isReady: true }),
        ],
        [
          `POST /api/admin/articles/${id(letter)}/unmark-ready`,
          ({ body }: Call) => change(letter, body, { isReady: false }),
        ],
        [
          `POST /api/admin/articles/${id(letter)}/publish`,
          ({ body }: Call) =>
            change(letter, body, { status: 'published', isReady: false, publishedAt: NOW }),
        ],
        [
          `POST /api/admin/articles/${id(letter)}/unpublish`,
          ({ body }: Call) => change(letter, body, { status: 'draft' }),
        ],
      ]),
    ),
  });
  renderAdmin('/admin/board', <BoardPage />);
  await screen.findByRole('region', { name: 'Ideas' });
  return api;
}
const column = (name: string) => within(screen.getByRole('region', { name }));
const move = async (card: string, to: string) => {
  screen.getByRole('button', { name: `Move ${card}` }).focus();
  await user.keyboard('{Enter}');
  await user.click(await screen.findByRole('menuitem', { name: to }));
};

/** Thẻ sang cột khác là một thẻ mới dựng, nên bàn phím phải được đưa theo. */
const isStandingOn = (card: string) =>
  waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('button', { name: `Move ${card}` }));
  });

test('AC-68: đưa một ý qua đủ bốn cột, đăng thì phải xác nhận', async () => {
  const api = await serve([], [{ id: id('1'), text: 'Ý hay\nthêm chi tiết', createdAt: NOW }]);
  await column('Ideas').findByText(/Ý hay/);
  await move('Ý hay', 'Writing');
  await column('Writing').findByRole('link', { name: 'Ý hay' });
  await isStandingOn('Ý hay');
  screen.getByText('Ý hay moved to Writing.');
  await move('Ý hay', 'Ready to publish');
  await column('Ready to publish').findByRole('link', { name: 'Ý hay' });
  await move('Ý hay', 'Published');
  expect(api.sent(`POST /api/admin/articles/${id('2')}/publish`)).toHaveLength(0);
  await user.click(await screen.findByRole('button', { name: 'Publish' }));
  await column('Published').findByRole('link', { name: 'Ý hay' });
  await isStandingOn('Ý hay');
  screen.getByText('Ý hay moved to Published.');
});

test('BR-48: gỡ bài thì hỏi lại trước, bấm Cancel thì không có gì xảy ra', async () => {
  const api = await serve([
    articleOf({ id: id('a'), title: 'Đang đăng', status: 'published', publishedAt: NOW }),
  ]);
  await column('Published').findByText('Đang đăng');
  await move('Đang đăng', 'Writing');
  await user.click(await screen.findByRole('button', { name: 'Cancel' }));
  expect(api.calls.filter(({ method }) => method === 'POST')).toEqual([]);
  await move('Đang đăng', 'Writing');
  await user.click(await screen.findByRole('button', { name: 'Unpublish' }));
  await column('Writing').findByText('Đang đăng');
});

test('kéo bài sẵn sàng vào Published thì cũng hỏi lại', async () => {
  const api = await serve([articleOf({ id: id('a'), title: 'Xong', isReady: true })]);
  await column('Ready to publish').findByText('Xong');
  const dataTransfer = { setData: () => undefined, effectAllowed: '', dropEffect: '' };
  fireEvent.dragStart(screen.getByRole('listitem'), { dataTransfer });
  fireEvent.drop(screen.getByRole('region', { name: 'Published' }), { dataTransfer });
  await screen.findByRole('dialog', { name: 'Publish "Xong"?' });
  expect(api.calls.filter(({ method }) => method === 'POST')).toEqual([]);
});

test('bài đã đổi ở nơi khác thì không đăng bản đang thấy, và thẻ báo lỗi', async () => {
  const articles = [articleOf({ id: id('a'), title: 'Cũ' })];
  await serve(articles);
  await column('Writing').findByText('Cũ');
  articles[0] = articleOf({ id: id('a'), title: 'Mới', version: 2 });
  await move('Cũ', 'Published');
  await user.click(await screen.findByRole('button', { name: 'Publish' }));
  await screen.findByRole('alert');
  await column('Writing').findByText('Mới');
});

test('kéo thả: chỉ thả được vào cột cho phép', async () => {
  const api = await serve([articleOf({ id: id('a'), title: 'Kéo' })]);
  await column('Writing').findByText('Kéo');
  const card = screen.getByRole('listitem');
  const dataTransfer = { setData: () => undefined, effectAllowed: '', dropEffect: '' };
  const dropOn = (name: string) => {
    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.dragOver(screen.getByRole('region', { name }), { dataTransfer });
    fireEvent.drop(screen.getByRole('region', { name }), { dataTransfer });
  };
  dropOn('Ideas');
  dropOn('Writing');
  expect(api.calls.filter(({ method }) => method === 'POST')).toEqual([]);
  dropOn('Ready to publish');
  await column('Ready to publish').findByText('Kéo');
});

test('chưa đủ điều kiện đăng thì thẻ nói rõ và có link mở bài', async () => {
  const { calls } = await serve([articleOf({ id: id('b'), title: 'Thiếu' })]);
  expect(calls).toBeDefined();
  await column('Writing').findByText('Thiếu');
  vi.unstubAllGlobals();
  fakeApi({
    'GET /api/admin/articles': () =>
      ok([articleOf({ id: id('b'), title: 'Thiếu' })], { page: 1, pageSize: 100, total: 1 }),
    'GET /api/admin/ideas': () => ok([]),
    [`POST /api/admin/articles/${id('b')}/publish`]: () =>
      failure(422, 'ARTICLE_NOT_PUBLISHABLE', []),
  });
  await move('Thiếu', 'Published');
  await user.click(await screen.findByRole('button', { name: 'Publish' }));
  await screen.findByRole('alert');
  expect(screen.getByRole('link', { name: /see what needs fixing/ }).getAttribute('href')).toBe(
    `/admin/articles/${id('b')}`,
  );
});

test('cột Published chỉ hiện 10 bài mới nhất và có link xem hết', async () => {
  const published = Array.from({ length: 12 }, (_, index) =>
    articleOf({
      id: String(index).padStart(24, '0'),
      title: `Bài ${index}`,
      status: 'published',
      publishedAt: new Date(Date.UTC(2026, 10, index + 1)).toISOString(),
    }),
  );
  await serve(published);
  await waitFor(() => {
    expect(column('Published').getAllByRole('listitem')).toHaveLength(10);
  });
  expect(column('Published').queryByText('Bài 1')).toBeNull();
  column('Published').getByText('Bài 11');
  column('Published').getByRole('link', { name: /View all 12/ });
});
