import type { SecurityAlert, TwoFactorStatus } from '@personal-hub/shared';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { PasswordPanel } from '../src/features/account/password-panel.tsx';
import { TwoFactorPanel } from '../src/features/account/two-factor-panel.tsx';
import { LoginForm } from '../src/features/auth/login-form.tsx';
import { AlertList } from '../src/features/security/alert-list.tsx';
import { session } from '../src/services/session.ts';
import { failure, fakeApi, noContent, ok, sessionOf } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

const NOW = '2026-12-29T02:00:00.000Z';
const ACCOUNT = '/api/admin/account';
const LOGIN = 'POST /api/auth/login';
const SECRET = 'GEZDGNBVGY3TQOJQ'.repeat(2);
const CODES = Array.from({ length: 10 }, (_, index) => `AAAAA-BBBB${'ABCDEFGHIJ'[index]}`);
const user = userEvent.setup();
const type = (label: string, text: string) => user.type(screen.getByLabelText(label), text);
const click = (name: string) => user.click(screen.getByRole('button', { name }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('đăng nhập', () => {
  const signIn = async () => {
    await type('Username', 'hieu');
    await type('Password', 'mat khau');
    await click('Sign in');
  };

  test('chỉ hỏi mã khi máy chủ đòi, sai mã thì ở lại bước đó, đúng thì vào', async () => {
    const answers = [
      failure(401, 'TWO_FACTOR_REQUIRED'),
      failure(403, 'TWO_FACTOR_INCORRECT', { attemptsLeft: 4 }),
      sessionOf('a'),
    ];
    const api = fakeApi({ [LOGIN]: () => answers.shift() ?? noContent });
    renderAdmin('/admin', <LoginForm />);
    expect(screen.queryByLabelText('6-digit code')).toBeNull();
    await signIn();

    const field = await screen.findByLabelText('6-digit code');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute('autocomplete')).toBe('one-time-code');
    await user.type(field, '111111');
    await click('Verify');
    expect((await screen.findByRole('alert')).textContent).toContain('4 attempts left');

    await user.clear(screen.getByLabelText('6-digit code'));
    await type('6-digit code', '222 222');
    await click('Verify');
    await waitFor(() => {
      expect(session.state.get().status).toBe('signed-in');
    });
    const credentials = { username: 'hieu', password: 'mat khau' };
    expect(api.sent(LOGIN).map(({ body }) => body)).toEqual([
      credentials,
      { ...credentials, code: '111111' },
      { ...credentials, code: '222 222' },
    ]);
  });

  test('đổi sang mã dự phòng, và quay lại nhập mật khẩu được', async () => {
    fakeApi({ [LOGIN]: () => failure(401, 'TWO_FACTOR_REQUIRED') });
    renderAdmin('/admin', <LoginForm />);
    await signIn();
    await screen.findByLabelText('6-digit code');
    await click('Use a recovery code');
    expect(screen.getByLabelText('Recovery code').getAttribute('inputmode')).not.toBe('numeric');
    await click('Back');
    expect(screen.getByLabelText<HTMLInputElement>('Password').value).toBe('');
  });
});

describe('bật và tắt 2 lớp', () => {
  const statusOf = (change: Partial<TwoFactorStatus>) =>
    ok({ enabledAt: null, recoveryCodesLeft: 0, ...change });

  test('bật: có mã QR, khóa để chép, rồi hiện mã dự phòng một lần', async () => {
    let status = statusOf({});
    const api = fakeApi({
      [`GET ${ACCOUNT}/two-factor`]: () => status,
      [`POST ${ACCOUNT}/two-factor/setup`]: () =>
        ok({ secret: SECRET, uri: `otpauth://totp/HieuTran.in?secret=${SECRET}` }),
      [`POST ${ACCOUNT}/two-factor/enable`]: () => {
        status = statusOf({ enabledAt: NOW, recoveryCodesLeft: 10 });
        return ok({ recoveryCodes: CODES });
      },
    });
    renderAdmin('/admin/security', <TwoFactorPanel />);
    await user.click(await screen.findByRole('button', { name: 'Turn on' }));
    const dialog = await screen.findByRole('dialog');
    within(dialog).getByRole('img', { name: /QR code/ });
    expect(dialog.textContent).toContain('GEZD GNBV GY3T QOJQ');
    expect(
      within(dialog)
        .getByRole('link', { name: /this phone/ })
        .getAttribute('href'),
    ).toContain('otpauth://');
    await type('Your password', 'mat khau');
    await type('6-digit code', '123456');
    await click('Turn on two-step sign-in');

    for (const code of CODES) await screen.findByText(code);
    expect(api.sent(`POST ${ACCOUNT}/two-factor/enable`)[0]?.body).toEqual({
      password: 'mat khau',
      secret: SECRET,
      code: '123456',
    });
    await click('I saved them');
    await screen.findByText(/10 recovery codes left/);
    expect(screen.queryByText(CODES[0] ?? '')).toBeNull();
  });

  test('sắp hết mã dự phòng thì nhắc, tắt thì phải nhập mật khẩu và mã', async () => {
    let status = statusOf({ enabledAt: NOW, recoveryCodesLeft: 2 });
    const api = fakeApi({
      [`GET ${ACCOUNT}/two-factor`]: () => status,
      [`POST ${ACCOUNT}/two-factor/disable`]: () => {
        status = statusOf({});
        return noContent;
      },
    });
    renderAdmin('/admin/security', <TwoFactorPanel />);
    await screen.findByText(/2 recovery codes left. Make new ones soon/);
    await click('Turn off');
    await type('Your password', 'mat khau');
    await type('6-digit code', '123456');
    await click('Turn off two-step sign-in');
    await screen.findByRole('button', { name: 'Turn on' });
    expect(api.sent(`POST ${ACCOUNT}/two-factor/disable`)[0]?.body).toEqual({
      password: 'mat khau',
      code: '123456',
    });
  });
});

describe('đổi mật khẩu', () => {
  const CHANGE = `POST ${ACCOUNT}/password`;
  const open = (enabledAt: string | null, change: () => ReturnType<typeof ok>) => {
    const api = fakeApi({
      [`GET ${ACCOUNT}/two-factor`]: () => ok({ enabledAt, recoveryCodesLeft: 0 }),
      [CHANGE]: change,
    });
    renderAdmin('/admin/security', <PasswordPanel />);
    return api;
  };
  const fill = async (newPassword: string, repeated = newPassword) => {
    await type('Current password', 'mat khau cu');
    await type('New password', newPassword);
    await type('New password again', repeated);
  };

  test.each([
    ['ngắn quá', 'ngan', 'ngan', /at least 12 characters/],
    ['hai lần khác nhau', 'mat khau moi 1', 'mat khau moi 2', /don't match/],
  ])('%s thì không gửi đi', async (_name, first, second, message) => {
    const api = open(null, () => noContent);
    await screen.findByLabelText('Current password');
    await fill(first, second);
    await click('Change password');
    expect((await screen.findByRole('alert')).textContent).toMatch(message);
    expect(api.sent(CHANGE)).toHaveLength(0);
  });

  test('đổi được, xóa sạch ô nhập và nói rõ các máy khác bị đăng xuất', async () => {
    const api = open(null, () => noContent);
    await screen.findByLabelText('Current password');
    expect(screen.queryByLabelText('6-digit code')).toBeNull();
    await fill('mat khau moi 1');
    await click('Change password');
    await screen.findByText(/Other devices were signed out/);
    expect(screen.getByLabelText<HTMLInputElement>('New password').value).toBe('');
    expect(api.sent(CHANGE)[0]?.body).toEqual({
      currentPassword: 'mat khau cu',
      newPassword: 'mat khau moi 1',
    });
  });

  test('đang bật 2 lớp thì có thêm ô mã, sai thì báo còn mấy lượt', async () => {
    const api = open(NOW, () => failure(403, 'TWO_FACTOR_INCORRECT', { attemptsLeft: 1 }));
    await screen.findByLabelText('6-digit code');
    await fill('mat khau moi 1');
    await type('6-digit code', '123456');
    await click('Change password');
    expect((await screen.findByRole('alert')).textContent).toContain('1 attempt left');
    expect(api.sent(CHANGE)[0]?.body).toMatchObject({ code: '123456' });
  });
});

describe('nút trong cảnh báo', () => {
  const alertOf = (kind: SecurityAlert['kind'], readAt: string | null = null): SecurityAlert => ({
    id: 'a'.repeat(24),
    kind,
    severity: 'high',
    count: 1,
    firstAt: NOW,
    lastAt: NOW,
    readAt,
  });
  const show = (alert: SecurityAlert) =>
    renderAdmin('/admin/security', <AlertList alerts={[alert]} />);

  test.each([
    'new_device',
    'session_reuse',
    'wrong_codes',
    'password_changed',
    'two_factor_off',
  ] as const)('%s: đăng xuất máy khác ngay tại chỗ, và tới chỗ đổi mật khẩu', async (kind) => {
    const api = fakeApi({ 'DELETE /api/admin/sessions': () => noContent });
    show(alertOf(kind));
    expect(screen.getByRole('link', { name: 'Change password' }).getAttribute('href')).toBe(
      '#change-password',
    );
    await click('Sign out other devices');
    await screen.findByText('Other devices are signed out.');
    expect(api.sent('DELETE /api/admin/sessions')).toHaveLength(1);
  });

  test.each([
    ['site_build_failed', 'Open Overview', '/admin'],
    ['cleanup_failed', 'Open Trash', '/admin/trash'],
  ] as const)('%s: có link %s', (kind, name, href) => {
    show(alertOf(kind));
    expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href);
  });

  test('đã đọc rồi, hoặc không có gì để làm, thì không có nút', () => {
    show(alertOf('new_device', NOW));
    show(alertOf('blocked_calls'));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
