import { expect, test } from 'vitest';
import { SkyCamera } from '../src/features/starfield/sky-camera.ts';
import { createStars, depthOf, projectStar } from '../src/features/starfield/star.ts';

const VIEW = { width: 1000, height: 600 };
const [star] = createStars(1, () => 0.6);
if (!star) throw new Error('không tạo được sao');

test('bay tới hay lui bao xa thì sao vẫn nằm trong bầu trời', () => {
  for (const camera of [0, 0.59, 0.61, 7.3, -4.2]) {
    const depth = depthOf(star, camera);
    expect(depth).toBeGreaterThanOrEqual(0);
    expect(depth).toBeLessThan(1);
  }
});

test('càng gần thì sao càng dạt ra khỏi tâm và to hơn, tới sát mắt thì tắt dần', () => {
  const [far, near, passing] = [0.9, 0.5, 0.02].map((depth) => projectStar(star, depth, VIEW));
  expect(near?.x).toBeGreaterThan(far?.x ?? Infinity);
  expect(near?.radius).toBeGreaterThan(far?.radius ?? Infinity);
  expect(passing?.alpha).toBeLessThan(0.2);
});

test('trang chủ bay theo thanh cuộn, trang khác chỉ trôi chậm', () => {
  const flownAfterScroll = (followsScroll: boolean) => {
    const camera = new SkyCamera();
    camera.followsScroll = followsScroll;
    camera.startAt(500);
    for (let frame = 0; frame < 120; frame += 1) camera.advance(1 / 60, 1100, 600);
    return camera.position;
  };
  expect(flownAfterScroll(true)).toBeCloseTo(0.34 + 0.014, 3);
  expect(flownAfterScroll(false)).toBeCloseTo(0.014, 3);
});

test('chuyển trang thì trời lướt tới một quãng rồi trở lại trôi chậm', () => {
  const camera = new SkyCamera();
  camera.glide();
  for (let frame = 0; frame < 240; frame += 1) camera.advance(1 / 60, 0, 600);
  expect(camera.position).toBeCloseTo(0.035 + 0.028, 3);
});
