import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import { LoginPage } from '../src/features/auth/login-page.tsx';
import { createQueryClient } from '../src/services/query-client.ts';
import { session } from '../src/services/session.ts';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const open = () =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
const type = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

test('hiện rồi giấu lại mật khẩu, chữ đã gõ còn nguyên và form chưa bị gửi', () => {
  const signIn = vi.spyOn(session, 'signIn');
  open();
  type('Password', 'mat khau');
  const field = screen.getByLabelText<HTMLInputElement>('Password');
  fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect([field.type, field.value]).toEqual(['text', 'mat khau']);
  fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(field.type).toBe('password');
  expect(signIn).not.toHaveBeenCalled();
});

test('gửi đúng tên và mật khẩu, trong lúc chờ thì nút bị khóa, sai thì báo lỗi', async () => {
  let fail: (error: Error) => void = () => undefined;
  const signIn = vi.spyOn(session, 'signIn').mockReturnValue(
    new Promise((_, reject) => {
      fail = reject;
    }),
  );
  open();
  type('Username', 'hieu');
  type('Password', 'sai mat khau');
  fireEvent.submit(screen.getByLabelText('Password').closest('form') as HTMLFormElement);
  const waiting = await screen.findByRole('button', { name: 'Signing in...' });
  expect(waiting.getAttribute('aria-disabled')).toBe('true');
  expect(signIn).toHaveBeenCalledWith({ username: 'hieu', password: 'sai mat khau' });
  fail(new Error('x'));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
});
