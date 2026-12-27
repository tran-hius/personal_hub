import type { TrashItem } from '@personal-hub/shared';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import TrashPage from '../src/pages/admin/trash.tsx';
import { failure, fakeApi, noContent, ok } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

const ID = '0123456789abcdef01234567';
const PURGE = `POST /api/admin/trash/${ID}/purge`;
const item: TrashItem = {
  id: ID,
  type: 'post',
  title: 'Bài cũ',
  version: 3,
  deletedAt: '2020-01-01T00:00:00.000Z',
  purgeAt: '2020-01-03T00:00:00.000Z',
};
const user = userEvent.setup();
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function openTrash(purge: () => ReturnType<typeof failure>, serverTime: string) {
  let items = [item];
  const api = fakeApi({
    'GET /api/admin/trash': () =>
      ok(items, { page: 1, pageSize: 20, total: items.length, serverTime }),
    [PURGE]: () => {
      const answer = purge();
      if (answer.status === 204) items = [];
      return answer;
    },
  });
  renderAdmin('/admin/trash', <TrashPage />);
  return api;
}

test('thời gian còn lại tính theo giờ máy chủ, không theo đồng hồ của máy này', async () => {
  openTrash(() => noContent, '2020-01-02T10:00:00.000Z');
  await screen.findByText(/14 hours left/);
});

test('đã hết hạn thì không khôi phục được', async () => {
  openTrash(() => noContent, '2020-01-03T00:00:00.000Z');
  await screen.findByText(/past the restore window/);
  expect(screen.getByRole('button', { name: 'Restore' })).toHaveProperty('ariaDisabled', 'true');
});

test('xóa hẳn: phải nhập mật khẩu, báo số lần còn lại, đúng thì bài biến mất', async () => {
  const answers = [failure(403, 'PASSWORD_INCORRECT', { attemptsLeft: 4 }), noContent];
  const api = openTrash(() => answers.shift() ?? noContent, '2020-01-02T00:00:00.000Z');
  await user.click(await screen.findByRole('button', { name: 'Delete permanently' }));
  const dialog = screen.getByRole('dialog', { name: 'Permanently delete "Bài cũ"?' });
  expect(dialog.textContent).toContain("This can't be undone");
  const confirm = screen.getByRole('button', { name: 'Delete permanently' });
  expect(confirm).toHaveProperty('ariaDisabled', 'true');

  await user.type(screen.getByLabelText('Enter your password again'), 'sai{Enter}');
  await screen.findByText(/4 attempts left/);
  expect(screen.getByLabelText<HTMLInputElement>('Enter your password again').value).toBe('');

  await user.type(screen.getByLabelText('Enter your password again'), 'đúng{Enter}');
  await screen.findByText('The trash is empty.');
  expect(api.sent(PURGE).map(({ body }) => body)).toEqual([
    { version: 3, password: 'sai' },
    { version: 3, password: 'đúng' },
  ]);
});

test('sai quá nhiều lần: nói rõ phải đợi bao lâu', async () => {
  openTrash(
    () => failure(429, 'TOO_MANY_ATTEMPTS', { retryAfterSeconds: 900 }),
    '2020-01-02T00:00:00.000Z',
  );
  await user.click(await screen.findByRole('button', { name: 'Delete permanently' }));
  await user.type(screen.getByLabelText('Enter your password again'), 'sai{Enter}');
  await waitFor(() => {
    screen.getByText(/Try again in 15 minutes/);
  });
});

test('đã gửi lệnh xóa hẳn thì không bấm Hủy được nữa, và mất mạng thì báo ngay', async () => {
  let loseConnection = (): void => undefined;
  openTrash(() => failure(500, 'INTERNAL_ERROR'), '2020-01-02T00:00:00.000Z');
  await user.click(await screen.findByRole('button', { name: 'Delete permanently' }));
  await user.type(screen.getByLabelText('Enter your password again'), 'đúng');
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  window.dispatchEvent(new Event('offline'));
  vi.stubGlobal(
    'fetch',
    () =>
      new Promise((_resolve, reject) => {
        loseConnection = () => {
          reject(new TypeError('mất mạng'));
        };
      }),
  );
  await user.keyboard('{Enter}');
  await screen.findByText('Deleting...');
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveProperty('ariaDisabled', 'true');
  await user.keyboard('{Escape}');
  screen.getByText('Deleting...');
  loseConnection();
  await screen.findByText(/connection/);
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveProperty('ariaDisabled', null);
  vi.restoreAllMocks();
  window.dispatchEvent(new Event('online'));
});
