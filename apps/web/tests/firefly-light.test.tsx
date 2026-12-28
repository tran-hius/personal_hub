import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FireflyLight } from '../src/features/firefly-light/firefly-light.tsx';
import { FireflySwarm } from '../src/features/firefly-light/firefly-swarm.ts';
import { runEachFrame } from '../src/features/starfield/run-each-frame.ts';

const HERE = { x: 400, y: 300 };
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

function fly(swarm: FireflySwarm, seconds: number) {
  for (let frame = 0; frame < seconds * 60; frame += 1) swarm.advance(1 / 60);
}

/** Dãy số cố định, để mỗi lần chạy test đàn đom đóm bay y như nhau. */
function sameEveryTime() {
  let state = 7;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
const createSwarm = () => new FireflySwarm(9, sameEveryTime());

test('đèn hiện ngay tại con trỏ, không lướt tới từ góc màn hình', () => {
  const swarm = createSwarm();
  swarm.callTo(HERE);
  swarm.advance(1 / 60);
  expect(distance(swarm.lamp, HERE)).toBeLessThan(1);
});

test('đèn đuổi theo con trỏ một cách êm, rồi tới đúng chỗ', () => {
  const swarm = createSwarm();
  swarm.callTo(HERE);
  fly(swarm, 1);
  const there = { x: 900, y: 500 };
  swarm.callTo(there);
  swarm.advance(1 / 60);
  expect(distance(swarm.lamp, there)).toBeGreaterThan(300);
  fly(swarm, 1.5);
  expect(distance(swarm.lamp, there)).toBeLessThan(2);
});

test('đom đóm luôn bay quanh đèn: không con nào đậu yên, không con nào bỏ đi xa', () => {
  const swarm = createSwarm();
  swarm.callTo(HERE);
  fly(swarm, 4);
  for (let second = 0; second < 20; second += 1) {
    const before = swarm.flies.map(({ x, y }) => ({ x, y }));
    fly(swarm, 1);
    swarm.flies.forEach((one, index) => {
      expect(distance(one, HERE)).toBeLessThan(230);
      expect(distance(one, before[index] ?? one)).toBeGreaterThan(1);
    });
  }
});

test('đom đóm chớp sáng lệch nhịp nhau', () => {
  const swarm = createSwarm();
  swarm.callTo(HERE);
  fly(swarm, 3);
  const lights = swarm.flies.map(({ brightness }) => brightness);
  expect(Math.max(...lights) - Math.min(...lights)).toBeGreaterThan(0.3);
  for (const light of lights) {
    expect(light).toBeGreaterThanOrEqual(0);
    expect(light).toBeLessThanOrEqual(1);
  }
});

test('con trỏ rời trang thì đèn tắt dần và đàn đom đóm tản ra', () => {
  const swarm = createSwarm();
  swarm.callTo(HERE);
  fly(swarm, 3);
  expect(swarm.level).toBeGreaterThan(0.95);
  const spread = () => swarm.flies.reduce((sum, one) => sum + distance(one, swarm.lamp), 0);
  const gathered = spread();
  swarm.dismiss();
  fly(swarm, 0.2);
  expect(swarm.isGone).toBe(false);
  fly(swarm, 0.8);
  expect(spread()).toBeGreaterThan(gathered * 1.5);
  fly(swarm, 4);
  expect(swarm.isGone).toBe(true);
});

let frames: FrameRequestCallback[] = [];
let now = 0;
beforeEach(() => {
  frames = [];
  now = performance.now();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Chạy tiếp chừng này khung hình. */
function play(count: number) {
  for (let frame = 0; frame < count; frame += 1) {
    now += 16;
    for (const callback of frames.splice(0)) callback(now);
  }
}
const layer = () => document.querySelector<HTMLElement>('.firefly-light');
const move = (pointerType: string) => {
  fireEvent(
    window,
    Object.assign(new MouseEvent('pointermove', { clientX: 120, clientY: 80 }), { pointerType }),
  );
};

test('gọi dừng ngay trong một khung hình thì vòng vẽ dừng hẳn', () => {
  let drawn = 0;
  const stop = runEachFrame(() => {
    drawn += 1;
    stop();
  });
  play(5);
  expect(drawn).toBe(1);
});

test('rê chuột thì đèn sáng tại con trỏ, rời trang một lúc thì ngừng vẽ', () => {
  render(<FireflyLight isMoving isQuiet={false} />);
  expect(frames).toHaveLength(0);
  move('mouse');
  play(30);
  const lamp = layer()?.firstElementChild as HTMLElement;
  expect(lamp.style.transform).toBe('translate3d(120px, 80px, 0)');
  expect(Number(layer()?.style.opacity)).toBeGreaterThan(0.5);
  fireEvent.pointerLeave(document.documentElement);
  play(400);
  expect(frames).toHaveLength(0);
  expect(layer()?.style.opacity).toBe('0');
});

test('chuột đi vào khung video thì đèn tắt, không kẹt ở mép video', () => {
  render(
    <>
      <iframe title="video" />
      <FireflyLight isMoving isQuiet />
    </>,
  );
  move('mouse');
  play(30);
  fireEvent.pointerOver(screen.getByTitle('video'));
  play(400);
  expect(frames).toHaveLength(0);
  expect(layer()?.style.opacity).toBe('0');
});

test('gỡ khỏi trang thì ngừng vẽ và không còn nghe chuột', () => {
  const { unmount } = render(<FireflyLight isMoving isQuiet={false} />, { reactStrictMode: true });
  move('mouse');
  expect(frames).toHaveLength(1);
  unmount();
  expect(frames).toHaveLength(0);
  move('mouse');
  expect(frames).toHaveLength(0);
});

test('chạm bằng ngón tay thì không có đèn', () => {
  render(<FireflyLight isMoving isQuiet={false} />);
  move('touch');
  expect(frames).toHaveLength(0);
});

test('hiệu ứng đang tắt thì không có gì cả', () => {
  render(<FireflyLight isMoving={false} isQuiet={false} />);
  expect(layer()).toBeNull();
  move('mouse');
  expect(frames).toHaveLength(0);
});

test('trang đọc dài chỉ còn quầng sáng nhẹ, không có đom đóm', () => {
  render(<FireflyLight isMoving isQuiet />);
  expect(layer()?.querySelectorAll('.lamp-glow')).toHaveLength(1);
  expect(layer()?.querySelectorAll('.lamp-firefly')).toHaveLength(0);
  expect(layer()?.dataset['quiet']).toBe('true');
});
