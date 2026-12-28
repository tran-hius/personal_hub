type Point = { x: number; y: number };

/** Tính nết riêng của một con: bay gần hay xa đèn, nhanh hay chậm, chớp dày hay thưa. */
type Habit = {
  radius: number;
  /** Vòng bay dẹt theo bề dọc, như nhìn đàn đom đóm từ bên cạnh. */
  flatness: number;
  /** Radian mỗi giây. Số âm thì bay ngược chiều. */
  turn: number;
  /** Bám theo đèn chặt tới đâu. Con bám lỏng bị bỏ lại lâu hơn khi rê chuột nhanh. */
  chase: number;
  phase: number;
  blink: number;
  size: number;
};
export type Firefly = Point & { vx: number; vy: number; brightness: number; habit: Habit };

const TAU = Math.PI * 2;
/** Cản không khí: đủ để bay lượn mềm, không nảy qua nảy lại như lò xo. */
const DRAG = 3.4;
const TOP_SPEED = 900;
const DIMMEST = 0.14;

/** `share` từ 0 tới 1 chia đều cả đàn quanh đèn, để không con nào chồng lên con nào. */
export function createFirefly(share: number, random: () => number): Firefly {
  const between = (low: number, high: number) => low + (high - low) * random();
  const habit: Habit = {
    radius: 38 + 98 * ((share * 5) % 1) + between(-8, 14),
    flatness: between(0.55, 0.9),
    turn: between(0.45, 1.05) * (random() < 0.4 ? -1 : 1),
    chase: between(7, 16),
    phase: share * TAU + between(-0.3, 0.3),
    blink: between(1.5, 3.1),
    size: between(0.7, 1.15),
  };
  const start = orbitPoint(habit, 0, 1.5);
  return { ...start, vx: 0, vy: 0, brightness: 0, habit };
}

/** Chỗ con này muốn tới, tính từ đèn. Hai sóng lệch nhịp làm vòng bay không bao giờ lặp y hệt. */
function orbitPoint(
  { radius, flatness, turn, phase }: Habit,
  clock: number,
  spread: number,
): Point {
  const angle = phase + turn * clock;
  const wander =
    1 + 0.26 * Math.sin(clock * 0.83 + phase * 3) + 0.14 * Math.sin(clock * 1.9 + phase);
  const reach = radius * wander * spread;
  return {
    x: Math.cos(angle) * reach + 9 * Math.sin(clock * 2.3 + phase * 5),
    y: Math.sin(angle) * reach * flatness + 7 * Math.sin(clock * 2.9 + phase * 7),
  };
}

/** Đom đóm thật sáng bừng lên nhanh rồi tắt chậm, và nghỉ một lúc giữa hai lần. */
function glowOf({ blink, phase }: Habit, clock: number): number {
  const beat = (clock / blink + phase / TAU) % 1;
  const flash = beat < 0.22 ? beat / 0.22 : Math.max(0, 1 - (beat - 0.22) / 0.6);
  return DIMMEST + (1 - DIMMEST) * flash * flash * (3 - 2 * flash);
}

/** Bay tiếp một nhịp. `times` là số giây của nhịp này, rồi tới giờ chung của cả đàn. */
export function moveFirefly(
  firefly: Firefly,
  around: { center: Point; spread: number },
  [seconds, clock]: [seconds: number, clock: number],
): void {
  const { habit } = firefly;
  const goal = orbitPoint(habit, clock, around.spread);
  const slow = Math.exp(-DRAG * seconds);
  firefly.vx = (firefly.vx + (around.center.x + goal.x - firefly.x) * habit.chase * seconds) * slow;
  firefly.vy = (firefly.vy + (around.center.y + goal.y - firefly.y) * habit.chase * seconds) * slow;
  const rush = Math.max(1, Math.hypot(firefly.vx, firefly.vy) / TOP_SPEED);
  firefly.x += (firefly.vx / rush) * seconds;
  firefly.y += (firefly.vy / rush) * seconds;
  firefly.brightness = glowOf(habit, clock);
}
