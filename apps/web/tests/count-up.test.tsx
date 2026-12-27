import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CountUp } from '../src/components/count-up.tsx';
import { VisibleObserver } from './support/visible-observer.ts';

const setup = (isReduced: boolean) => {
  vi.stubGlobal('IntersectionObserver', VisibleObserver);
  vi.stubGlobal('matchMedia', () => ({ matches: isReduced, addEventListener: () => undefined }));
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('chạy từ 0 rồi dừng đúng ở số thật, có dấu phẩy ngăn hàng nghìn', async () => {
  setup(false);
  const { container } = render(<CountUp to={1234} />);
  expect(container.textContent).toBe('0');
  await waitFor(
    () => {
      expect(container.textContent).toBe('1,234');
    },
    { timeout: 4000 },
  );
});

test('máy bật giảm chuyển động thì hiện luôn số thật', async () => {
  setup(true);
  render(<CountUp to={50} />);
  expect(await screen.findByText('50', {}, { timeout: 200 })).toBeTruthy();
});
