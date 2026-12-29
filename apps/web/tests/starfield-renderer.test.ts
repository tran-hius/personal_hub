import { afterEach, expect, test, vi } from 'vitest';
import { SkyCamera } from '../src/features/starfield/sky-camera.ts';
import { StarfieldRenderer } from '../src/features/starfield/starfield-renderer.ts';

/** Canvas giả đếm số lần vẽ vệt (gradient dọc đường bay là dấu riêng của sao băng). */
function fakeCanvas() {
  const canvas = document.createElement('canvas');
  Object.defineProperties(canvas, {
    clientWidth: { value: 1200 },
    clientHeight: { value: 800 },
  });
  let gradients = 0;
  const context = {
    canvas,
    setTransform: () => undefined,
    clearRect: () => undefined,
    beginPath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    stroke: () => undefined,
    createLinearGradient: () => {
      gradients += 1;
      return { addColorStop: () => undefined };
    },
    globalAlpha: 1,
    strokeStyle: '',
    lineWidth: 1,
    lineCap: '',
  } as unknown as CanvasRenderingContext2D;
  return { context, streaksDrawn: () => gradients };
}

afterEach(() => {
  vi.restoreAllMocks();
});

/** Chạy tiếp từng khung nhỏ, tối đa `seconds` giây. */
function play(renderer: StarfieldRenderer, seconds: number) {
  for (let frame = 0; frame < seconds * 60; frame += 1) renderer.advance(1 / 60);
}

test('trang chủ: trong vòng chờ tối đa, có vệt sao băng được vẽ', () => {
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
  const sky = fakeCanvas();
  const renderer = new StarfieldRenderer(sky.context, new SkyCamera());
  renderer.resize();
  renderer.isImmersive = true;
  // Khoảng cách lớn nhất giữa hai vệt là 15 giây, nên trong 20 giây chắc chắn có.
  play(renderer, 20);
  expect(sky.streaksDrawn()).toBeGreaterThan(0);
});

test('trang khác: không bao giờ vẽ sao băng', () => {
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
  const sky = fakeCanvas();
  const renderer = new StarfieldRenderer(sky.context, new SkyCamera());
  renderer.resize();
  renderer.isImmersive = false;
  play(renderer, 30);
  expect(sky.streaksDrawn()).toBe(0);
});
