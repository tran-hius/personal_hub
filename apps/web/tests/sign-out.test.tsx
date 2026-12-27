import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SignOutButton } from '../src/features/auth/sign-out-button.tsx';
import { localBackup } from '../src/features/editor/local-backup.ts';
import { ARTICLE_ID } from './support/article.ts';
import { fakeApi, noContent } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

const LOGOUT = 'POST /api/auth/logout';
const user = userEvent.setup();
beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('không còn phần chưa lưu thì đăng xuất ngay', async () => {
  const api = fakeApi({ [LOGOUT]: () => noContent });
  renderAdmin('/admin', <SignOutButton />);
  await user.click(screen.getByRole('button', { name: 'Sign out' }));
  await waitFor(() => {
    expect(api.sent(LOGOUT)).toHaveLength(1);
  });
});

test('còn phần chưa lưu thì hỏi trước, và không để lại bài viết dở cho người dùng máy sau', async () => {
  const api = fakeApi({ [LOGOUT]: () => noContent });
  const changes = { content: 'viết dở' };
  localBackup.write(localBackup.newKey(ARTICLE_ID), { version: 1, savedAt: '', changes });
  localStorage.setItem('của trang khác', 'giữ nguyên');
  renderAdmin('/admin', <SignOutButton />);
  await user.click(screen.getByRole('button', { name: 'Sign out' }));
  const dialog = await screen.findByRole('dialog', { name: 'Sign out with unsaved work?' });
  expect(api.sent(LOGOUT)).toHaveLength(0);
  expect(localBackup.hasAny()).toBe(true);
  const confirm = [...dialog.querySelectorAll('button')].find(
    ({ textContent }) => textContent === 'Sign out',
  );
  if (confirm) await user.click(confirm);
  await waitFor(() => {
    expect(localBackup.hasAny()).toBe(false);
  });
  expect(localStorage.getItem('của trang khác')).toBe('giữ nguyên');
});
