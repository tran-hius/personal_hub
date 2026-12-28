import type { SecurityAlert, SecuritySummary } from '@personal-hub/shared';
import { cleanup, fireEvent, renderHook, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { CriticalBanner } from '../src/features/security/critical-banner.tsx';
import { whenOf } from '../src/features/security/describe-alert.ts';
import { SecurityCard } from '../src/features/security/security-card.tsx';
import { useRecentlyActive } from '../src/components/use-recently-active.ts';
import SecurityPage from '../src/pages/admin/security.tsx';
import { failure, fakeApi, noContent, ok } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

const NOW = '2026-12-28T09:42:00.000Z';
const user = userEvent.setup();
const alertOf = (id: string, change: Partial<SecurityAlert> = {}): SecurityAlert => ({
  id: id.repeat(24),
  kind: 'password_guessing',
  severity: 'critical',
  count: 1,
  firstAt: NOW,
  lastAt: NOW,
  readAt: null,
  ...change,
});
const summaryOf = (change: Partial<SecuritySummary> = {}): SecuritySummary => ({
  address: '203.0.113.9',
  unread: 0,
  critical: null,
  last24h: { failedLogins: 12, blockedCalls: 34, serverErrors: 0 },
  ...change,
});
const SUMMARY = 'GET /api/admin/security/summary';
const ALERTS = 'GET /api/admin/security/alerts';
const READ = 'POST /api/admin/security/alerts/read';
const TEST = 'POST /api/admin/security/alerts/test';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('dải đỏ nằm đó tới khi bấm đã xem, và chỉ đánh dấu đúng thông báo đang hiện', async () => {
  let critical: SecurityAlert | null = alertOf('a');
  const api = fakeApi({
    [SUMMARY]: () => ok(summaryOf({ critical })),
    [READ]: () => {
      critical = null;
      return noContent;
    },
  });
  renderAdmin('/admin', <CriticalBanner />);
  await screen.findByRole('alert');
  screen.getByText('Someone is trying many passwords');
  await user.click(screen.getByRole('button', { name: 'Mark as read' }));
  await waitFor(() => {
    expect(screen.queryByRole('alert')).toBeNull();
  });
  expect(api.sent(READ)[0]?.body).toEqual({ ids: ['a'.repeat(24)] });
});

test('không có mức Critical thì không có dải đỏ, dù còn thông báo khác chưa đọc', async () => {
  const api = fakeApi({ [SUMMARY]: () => ok(summaryOf({ unread: 3 })) });
  renderAdmin('/admin', <CriticalBanner />);
  await waitFor(() => {
    expect(api.sent(SUMMARY)).toHaveLength(1);
  });
  expect(screen.queryByRole('alert')).toBeNull();
});

test('thẻ Security nói rõ khi máy chủ không đọc được địa chỉ', async () => {
  fakeApi({ [SUMMARY]: () => ok(summaryOf({ address: 'unknown' })) });
  renderAdmin('/admin', <SecurityCard />);
  await screen.findByText("The server can't read your network address.");
  screen.getByText('12');
  screen.getByText('Wrong passwords');
});

test('mức nặng nhẹ và trạng thái chưa đọc đều có chữ, không chỉ có màu', async () => {
  let alerts = [
    alertOf('a'),
    alertOf('b', { kind: 'cleanup_failed', severity: 'low', readAt: NOW }),
    alertOf('c', { kind: 'new_device', severity: 'high' }),
  ];
  const api = fakeApi({
    [SUMMARY]: () => ok(summaryOf()),
    [ALERTS]: () => ok(alerts, { page: 1, pageSize: 20, total: 3 }),
    [READ]: () => {
      alerts = alerts.map((alert) => ({ ...alert, readAt: NOW }));
      return noContent;
    },
  });
  renderAdmin('/admin/security', <SecurityPage />);
  await screen.findByText('Critical, unread');
  screen.getByText('Low');
  await user.click(screen.getByRole('button', { name: 'Mark these as read' }));
  await screen.findByText('Critical');
  expect(api.sent(READ)[0]?.body).toEqual({ ids: ['a'.repeat(24), 'c'.repeat(24)] });
  expect(screen.queryByRole('button', { name: 'Mark these as read' })).toBeNull();
});

test('gửi thử: nói đúng chuyện gì đã xảy ra với email', async () => {
  let email = 'off';
  fakeApi({
    [SUMMARY]: () => ok(summaryOf()),
    [ALERTS]: () => ok([], { page: 1, pageSize: 20, total: 0 }),
    [TEST]: () => (email === 'hỏng' ? failure(429, 'RATE_LIMITED') : ok({ email })),
  });
  renderAdmin('/admin/security', <SecurityPage />);
  await screen.findByText(/Nothing unusual/);
  const button = screen.getByRole('button', { name: 'Send test alert' });
  await user.click(button);
  await screen.findByText(/Email isn't set up yet/);
  email = 'sent';
  await user.click(button);
  await screen.findByText(/Check your inbox/);
  email = 'hỏng';
  await user.click(button);
  await screen.findByRole('alert');
});

test('thời gian: một lần thì một mốc, nhiều lần thì có số lần và khoảng giờ', () => {
  expect(whenOf(alertOf('a'))).not.toContain('to');
  const lasting = alertOf('a', { count: 30, lastAt: '2026-12-28T09:58:00.000Z' });
  expect(whenOf(lasting)).toMatch(/^30 times, .+ to .+$/);
});

test('bỏ máy quá lâu thì coi là không dùng, đụng vào là dùng lại', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useRecentlyActive(1_000));
  act(() => {
    vi.advanceTimersByTime(999);
    fireEvent.keyDown(window);
    vi.advanceTimersByTime(999);
  });
  expect(result.current).toBe(true);
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(result.current).toBe(false);
  act(() => {
    fireEvent.pointerMove(window);
  });
  expect(result.current).toBe(true);
});
