import type { AdminSeries } from '@personal-hub/shared';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, expect, test } from 'vitest';
import SeriesPage from '../src/pages/admin/series.tsx';
import { articleOf } from './support/article.ts';
import { fakeApi, failure, noContent, ok } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

// jsdom chưa có các hàm mà ô chọn của Radix cần.
beforeAll(() => {
  Object.assign(Element.prototype, {
    hasPointerCapture: () => false,
    scrollIntoView: () => undefined,
  });
});

afterEach(cleanup);

const user = userEvent.setup();
const id = (digit: number) => String(digit).repeat(24);
const inSeries = (digit: number, title: string, change = {}) => ({
  id: id(digit),
  title,
  status: 'published' as const,
  inTrash: false,
  ...change,
});
const series: AdminSeries = {
  id: id(9),
  slug: 'hoc-may',
  name: 'Học máy',
  description: '',
  version: 4,
  articles: [inSeries(1, 'Một'), inSeries(2, 'Hai', { status: 'draft' })],
};
const PATCH = `PATCH /api/admin/series/${series.id}`;

function setUp(handlers: Parameters<typeof fakeApi>[0] = {}) {
  let current = series;
  const free = articleOf({ id: id(3), title: 'Ba' });
  const taken = articleOf({ id: id(1), title: 'Một' });
  const api = fakeApi({
    'GET /api/admin/series': () => ok([current]),
    'GET /api/admin/articles': () => ok([free, taken], { page: 1, pageSize: 100, total: 2 }),
    [PATCH]: () => {
      current = { ...current, version: current.version + 1 };
      return ok(current);
    },
    ...handlers,
  });
  renderAdmin('/admin/series', <SeriesPage />);
  return api;
}

test('đổi thứ tự rồi thêm bài: gửi trọn danh sách và phiên bản mới nhất', async () => {
  const api = setUp();
  await user.click(await screen.findByRole('button', { name: 'Move Hai up' }));
  await waitFor(() => {
    expect(api.sent(PATCH)[0]?.body).toEqual({ version: 4, articleIds: [id(2), id(1)] });
  });
  const select = screen.getByLabelText('Add a post to the end');
  await within(select).findByText('Choose a post');
  await user.click(select);
  await screen.findByRole('option', { name: 'Ba' });
  expect(screen.queryByRole('option', { name: 'Một' })).toBeNull();
  await user.click(screen.getByRole('option', { name: 'Ba' }));
  expect(api.sent(PATCH)).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Add to series' }));
  await waitFor(() => {
    expect(api.sent(PATCH)[1]?.body).toEqual({ version: 5, articleIds: [id(1), id(2), id(3)] });
  });
});

test('bỏ bài khỏi chuỗi, sửa tên và giới thiệu', async () => {
  const api = setUp();
  await user.click(await screen.findByRole('button', { name: 'Remove Một from the series' }));
  await waitFor(() => {
    expect(api.sent(PATCH)[0]?.body).toEqual({ version: 4, articleIds: [id(2)] });
  });
  await user.click(screen.getByRole('button', { name: 'Edit Học máy' }));
  const dialog = await screen.findByRole('dialog');
  const name = within(dialog).getByLabelText('Name');
  await user.clear(name);
  await user.type(name, 'Tên mới');
  await user.type(within(dialog).getByLabelText('About'), 'Đọc lần lượt');
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));
  await waitFor(() => {
    expect(api.sent(PATCH)[1]?.body).toMatchObject({
      name: 'Tên mới',
      description: 'Đọc lần lượt',
    });
  });
});

test('trùng tên thì báo ngay ở ô nhập, xóa chuỗi thì hỏi lại', async () => {
  const api = setUp({
    'POST /api/admin/series': () => failure(409, 'SERIES_NAME_TAKEN'),
    [`DELETE /api/admin/series/${series.id}`]: () => noContent,
  });
  await user.type(await screen.findByLabelText('New series'), 'Học máy{Enter}');
  expect((await screen.findByRole('alert')).textContent).toBe('lỗi SERIES_NAME_TAKEN');

  await user.click(screen.getByRole('button', { name: 'Delete Học máy' }));
  await user.click(await screen.findByRole('button', { name: 'Delete series' }));
  await waitFor(() => {
    expect(api.sent(`DELETE /api/admin/series/${series.id}`)).toHaveLength(1);
  });
});
