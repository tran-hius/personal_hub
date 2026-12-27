import { act, cleanup, render, screen } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PageTransition } from '../src/features/site/page-transition.tsx';
import { EXIT_MS, turnPage, useLeaving } from '../src/features/site/page-turn.ts';

let isReduced = false;

function Shell() {
  const { pathname } = useLocation();
  return (
    <div data-testid="shell" data-leaving={useLeaving(pathname) ? '' : undefined}>
      <PageTransition path={pathname}>
        <Outlet />
      </PageTransition>
    </div>
  );
}

const isLeaving = () => 'leaving' in screen.getByTestId('shell').dataset;
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

async function open(loadSecond: () => Promise<null> = () => Promise.resolve(null)) {
  const router = createMemoryRouter([
    {
      element: <Shell />,
      middleware: [turnPage],
      HydrateFallback: () => null,
      children: [
        { path: '/', element: <h1>First</h1> },
        { path: '/second', element: <h1>Second</h1>, loader: loadSecond },
        { path: '/third', element: <h1>Third</h1> },
      ],
    },
  ]);
  render(<RouterProvider router={router} />);
  await wait(0);
  return router;
}
beforeEach(() => {
  isReduced = false;
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: isReduced }));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('trang đầu tiên hiện ngay, trang sau đợi trang cũ lùi đi rồi mới hiện', async () => {
  const router = await open();
  expect(screen.getByText('First').closest('[data-arriving]')).toBeNull();
  void router.navigate('/second');
  await wait(EXIT_MS - 20);
  expect([screen.queryByText('First') !== null, isLeaving()]).toEqual([true, true]);
  await wait(40);
  expect(screen.getByText('Second').closest('[data-arriving]')).not.toBeNull();
  expect([screen.queryByText('First'), isLeaving()]).toEqual([null, false]);
});

test('trang mới tải lâu thì trang cũ vẫn hiện rõ trong lúc chờ', async () => {
  const router = await open(
    () =>
      new Promise((resolve) => {
        setTimeout(resolve, 3000, null);
      }),
  );
  void router.navigate('/second');
  await wait(2900);
  expect([screen.queryByText('First') !== null, isLeaving()]).toEqual([true, false]);
  await wait(100 + EXIT_MS);
  screen.getByText('Second');
});

test('bấm sang chỗ khác giữa chừng thì chỉ tới trang bấm sau cùng', async () => {
  const router = await open();
  void router.navigate('/second');
  await wait(EXIT_MS / 2);
  void router.navigate('/third');
  await wait(EXIT_MS + 20);
  screen.getByText('Third');
  expect([router.state.location.pathname, isLeaving()]).toEqual(['/third', false]);
});

test('chỉ đổi phần sau dấu ? hoặc dấu # thì không có hiệu ứng', async () => {
  const router = await open();
  void router.navigate('/?q=a');
  await wait(0);
  void router.navigate('/?q=a#muc');
  await wait(0);
  expect([router.state.location.hash, isLeaving()]).toEqual(['#muc', false]);
});

test('máy bật giảm chuyển động thì sang trang ngay', async () => {
  isReduced = true;
  const router = await open();
  void router.navigate('/second');
  await wait(0);
  screen.getByText('Second');
});
