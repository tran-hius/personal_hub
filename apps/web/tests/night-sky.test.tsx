import { render } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Fog } from '../src/features/home/fog.tsx';
import { usePointerParallax } from '../src/features/home/pointer-parallax.ts';
import { useRef } from 'react';

afterEach(() => {
  vi.unstubAllGlobals();
});

test('sương có vài dải, mỗi dải một nhịp trôi riêng', () => {
  const { container } = render(<Fog />);
  const bands = container.querySelectorAll('.fog span');
  expect(bands.length).toBeGreaterThanOrEqual(3);
  const drifts = [...bands].map((band) => band.getAttribute('style') ?? '');
  // Mỗi dải có quãng trôi và nhịp riêng, không trôi đồng loạt.
  expect(new Set(drifts).size).toBe(bands.length);
  for (const style of drifts) expect(style).toContain('--drift');
});

function Scene() {
  const ref = useRef<HTMLDivElement>(null);
  usePointerParallax(ref);
  return <div ref={ref} data-testid="scene" />;
}

test('máy bật giảm chuyển động hoặc cảm ứng thì không gắn parallax', () => {
  const listeners = vi.fn();
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: listeners,
    removeEventListener: () => undefined,
  }));
  const moveListener = vi.spyOn(window, 'addEventListener');
  render(<Scene />);
  expect(moveListener).not.toHaveBeenCalledWith(
    'pointermove',
    expect.anything(),
    expect.anything(),
  );
  moveListener.mockRestore();
});

test('máy có chuột thật thì gắn parallax', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  const moveListener = vi.spyOn(window, 'addEventListener');
  render(<Scene />);
  expect(moveListener).toHaveBeenCalledWith('pointermove', expect.anything(), expect.anything());
  moveListener.mockRestore();
});
