import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { followParallax, parallaxOffset } from '../src/features/home/pointer-parallax.ts';

const VIEW = { width: 1000, height: 800 };

describe('parallaxOffset: lệch của con trỏ', () => {
  test('con trỏ ở giữa thì không lệch', () => {
    expect(parallaxOffset({ x: 500, y: 400 }, VIEW, 16)).toEqual({ x: 0, y: 0 });
  });

  test('ngược chiều con trỏ, chiều dọc nhẹ hơn, và không vượt quá tầm', () => {
    const right = parallaxOffset({ x: 1000, y: 400 }, VIEW, 16);
    expect(right.x).toBe(-16);
    const corner = parallaxOffset({ x: 0, y: 0 }, VIEW, 16);
    expect(corner.x).toBe(16);
    expect(corner.y).toBe(8);
    // Con trỏ ra ngoài mép cũng không dịch quá tầm.
    expect(parallaxOffset({ x: 5000, y: 5000 }, VIEW, 16)).toEqual({ x: -16, y: -8 });
  });
});

describe('followParallax: ghi biến CSS theo con trỏ', () => {
  let frames: FrameRequestCallback[] = [];
  beforeEach(() => {
    frames = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('innerWidth', VIEW.width);
    vi.stubGlobal('innerHeight', VIEW.height);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  const flush = () => {
    for (const frame of frames.splice(0)) frame(0);
  };
  const move = (x: number, y: number, pointerType = 'mouse') => {
    window.dispatchEvent(
      Object.assign(new MouseEvent('pointermove', { clientX: x, clientY: y }), { pointerType }),
    );
  };

  test('rê chuột thì đặt --par-x, --par-y; ngón tay thì bỏ qua; rời trang thì về 0', () => {
    const element = document.createElement('div');
    const stop = followParallax(element, 16);

    move(1000, 400);
    flush();
    expect(element.style.getPropertyValue('--par-x')).toBe('-16.0px');
    expect(element.style.getPropertyValue('--par-y')).toBe('0.0px');

    const before = element.style.getPropertyValue('--par-x');
    move(0, 0, 'touch');
    flush();
    expect(element.style.getPropertyValue('--par-x')).toBe(before);

    document.documentElement.dispatchEvent(new MouseEvent('pointerleave'));
    flush();
    expect(element.style.getPropertyValue('--par-x')).toBe('0.0px');

    // Nhiều lần rê trong một khung hình chỉ ghi một lần.
    move(1000, 800);
    move(0, 0);
    expect(frames).toHaveLength(1);

    stop();
    expect(element.style.getPropertyValue('--par-x')).toBe('');
  });
});
