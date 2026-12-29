import { describe, expect, test } from 'vitest';
import { ShootingStars } from '../src/features/starfield/shooting-stars.ts';

const VIEW = { width: 1200, height: 800 };

/** Dãy số cố định, để mỗi lần chạy sao băng rơi y như nhau. */
function sameEveryTime() {
  let state = 11;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** Chạy tiếp `seconds` giây, mỗi khung 1/60 giây, đếm số vệt mới xuất hiện. */
function run(sky: ShootingStars, seconds: number) {
  let appeared = 0;
  let had = sky.lines.length;
  for (let frame = 0; frame < seconds * 60; frame += 1) {
    sky.advance(1 / 60, VIEW);
    if (sky.lines.length > had) appeared += 1;
    had = sky.lines.length;
  }
  return appeared;
}

describe('AC-75: sao băng thưa và khó đoán', () => {
  test('phải chờ mới có vệt đầu, không có ngay lập tức', () => {
    const sky = new ShootingStars(sameEveryTime());
    expect(sky.lines).toHaveLength(0);
    run(sky, 5);
    expect(sky.lines).toHaveLength(0);
    expect(run(sky, 12)).toBeGreaterThan(0);
  });

  test('mỗi lúc nhiều nhất một vệt, và hai vệt luôn cách nhau ít nhất 6 giây', () => {
    const sky = new ShootingStars(sameEveryTime());
    let maxAtOnce = 0;
    let sinceLast = 99;
    const gaps: number[] = [];
    for (let frame = 0; frame < 60 * 300; frame += 1) {
      sky.advance(1 / 60, VIEW);
      maxAtOnce = Math.max(maxAtOnce, sky.lines.length);
      sinceLast += 1 / 60;
      if (sky.lines.length === 1 && sky.lines[0]?.alpha === 0) continue;
    }
    // Đếm lại khoảng cách giữa các lần thả bằng một lượt chạy riêng.
    const sky2 = new ShootingStars(sameEveryTime());
    let wasEmpty = true;
    for (let frame = 0; frame < 60 * 300; frame += 1) {
      sky2.advance(1 / 60, VIEW);
      const now = sky2.lines.length > 0;
      if (now && wasEmpty) {
        gaps.push(sinceLast);
        sinceLast = 0;
      }
      wasEmpty = !now;
      sinceLast += 1 / 60;
    }
    expect(maxAtOnce).toBe(1);
    expect(gaps.length).toBeGreaterThan(5);
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(6);
  });

  test('một vệt lóe lên rồi tắt, đi chéo và có đuôi sau đầu', () => {
    const sky = new ShootingStars(sameEveryTime());
    while (sky.lines.length === 0) sky.advance(1 / 60, VIEW);
    const start = sky.lines[0];
    if (!start) throw new Error('không có vệt');
    expect(start.alpha).toBeGreaterThanOrEqual(0);
    expect(Math.hypot(start.head.x - start.tail.x, start.head.y - start.tail.y)).toBeGreaterThan(
      10,
    );
    let brightest = 0;
    let moved = 0;
    for (let frame = 0; frame < 80; frame += 1) {
      sky.advance(1 / 60, VIEW);
      const line = sky.lines[0];
      if (!line) break;
      brightest = Math.max(brightest, line.alpha);
      moved = Math.hypot(line.head.x - start.head.x, line.head.y - start.head.y);
    }
    expect(brightest).toBeGreaterThan(0.3);
    expect(moved).toBeGreaterThan(50);
    // Sau hơn một giây thì tắt hẳn.
    expect(sky.lines).toHaveLength(0);
  });

  test('xóa thì mọi vệt biến mất ngay', () => {
    const sky = new ShootingStars(sameEveryTime());
    while (sky.lines.length === 0) sky.advance(1 / 60, VIEW);
    sky.clear();
    expect(sky.lines).toHaveLength(0);
  });
});
