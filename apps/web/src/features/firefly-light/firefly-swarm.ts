import { eased } from '../starfield/eased.ts';
import { createFirefly, moveFirefly, type Firefly } from './firefly.ts';

type Point = { x: number; y: number };

const LAMP_PER_SECOND = 9;
const BRIGHTEN_PER_SECOND = 4.5;
const FADE_PER_SECOND = 2.2;
/** Tắt tới mức này thì mắt không còn thấy, ngừng vẽ được. */
const GONE_LEVEL = 0.01;
/** Đèn tắt thì đom đóm bay rộng ra chừng này lần rồi mất hút. */
const SCATTER = 2.4;

/** Dời cả đèn lẫn đàn đom đóm tới chỗ mới, giữ nguyên đội hình. */
function carryTo({ lamp, flies }: Pick<FireflySwarm, 'lamp' | 'flies'>, point: Point): void {
  const shift = { x: point.x - lamp.x, y: point.y - lamp.y };
  for (const thing of [lamp, ...flies]) {
    thing.x += shift.x;
    thing.y += shift.y;
  }
}

/** Ngọn đèn đi theo con trỏ, và đàn đom đóm bay quanh nó. Chỉ tính toán, không đụng tới trang. */
export class FireflySwarm {
  readonly lamp: Point = { x: 0, y: 0 };
  readonly flies: Firefly[];
  /** Độ sáng chung, từ 0 tới 1. */
  level = 0;
  /** Nơi con trỏ đang ở. Không có nghĩa là con trỏ đã rời trang. */
  #target: Point | null = null;
  #seconds = 0;

  constructor(count: number, random: () => number = Math.random) {
    this.flies = Array.from({ length: count }, (_, index) => createFirefly(index / count, random));
  }

  get isGone(): boolean {
    return !this.#target && this.level < GONE_LEVEL;
  }

  /** Con trỏ đang ở đây. */
  callTo(point: Point): void {
    // Đang tắt hẳn thì sáng lên ngay tại chỗ, không lướt tới từ chỗ cũ.
    if (this.level < GONE_LEVEL) carryTo(this, point);
    this.#target = point;
  }

  dismiss(): void {
    this.#target = null;
  }

  advance(seconds: number): void {
    this.#seconds += seconds;
    const goingTo = this.#target ?? this.lamp;
    const follow = eased(seconds, LAMP_PER_SECOND);
    this.lamp.x += (goingTo.x - this.lamp.x) * follow;
    this.lamp.y += (goingTo.y - this.lamp.y) * follow;
    const [goal, rate] = this.#target ? [1, BRIGHTEN_PER_SECOND] : [0, FADE_PER_SECOND];
    this.level += (goal - this.level) * eased(seconds, rate);
    const around = { center: this.lamp, spread: this.#target ? 1 : SCATTER };
    for (const firefly of this.flies) moveFirefly(firefly, around, [seconds, this.#seconds]);
  }
}
