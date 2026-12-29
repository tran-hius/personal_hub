import type { View } from './star.ts';

/** Thưa: mỗi vệt cách nhau ít nhất chừng này giây, nhiều nhất chừng kia. */
const MIN_GAP = 6;
const MAX_GAP = 15;
/** Một vệt sống chừng này giây: lóe lên rồi tắt. */
const LIFE = 1.1;
/** Quãng đường đi hết đời, theo phần chiều chéo màn hình. */
const TRAVEL = 0.42;
/** Dài đuôi, theo phần quãng đường. */
const TAIL = 0.22;

/** Một vệt sao băng đang bay. `age` từ 0 tới `LIFE`. */
type Streak = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  reach: number;
  age: number;
};
export type StreakLine = {
  head: { x: number; y: number };
  tail: { x: number; y: number };
  alpha: number;
};

/** Lóe nhanh rồi tắt chậm, nên đầu đời sáng hơn cuối đời. */
const brightnessAt = (age: number): number => {
  const life = age / LIFE;
  return Math.max(0, Math.sin(Math.PI * life) ** 0.6 * (1 - life));
};

/**
 * Thi thoảng thả một sao băng kéo chéo qua trời. Chỉ tính toán, không đụng tới canvas.
 * Mỗi lần cách nhau một quãng ngẫu nhiên, nên không bao giờ dồn dập hay lặp đều.
 */
export class ShootingStars {
  readonly #random: () => number;
  #streaks: Streak[] = [];
  #nextIn: number;

  constructor(random: () => number = Math.random) {
    this.#random = random;
    this.#nextIn = this.#gap();
  }

  #gap(): number {
    return MIN_GAP + this.#random() * (MAX_GAP - MIN_GAP);
  }

  #spawn({ width, height }: View): void {
    const reach = Math.hypot(width, height) * TRAVEL;
    // Bắt đầu ở nửa trên, kéo xuống chéo sang trái hoặc phải.
    const toLeft = this.#random() < 0.5;
    const angle = (0.17 + this.#random() * 0.22) * Math.PI;
    this.#streaks.push({
      x: width * (0.1 + this.#random() * 0.8),
      y: height * this.#random() * 0.5,
      dx: Math.cos(angle) * (toLeft ? -1 : 1),
      dy: Math.sin(angle),
      reach,
      age: 0,
    });
  }

  /** Trống nếu chưa tới lúc. Rời trang chủ thì gọi để xóa các vệt đang bay. */
  clear(): void {
    this.#streaks = [];
  }

  advance(seconds: number, view: View): void {
    this.#nextIn -= seconds;
    // Một vệt mỗi lúc: chỉ thả khi trời quang.
    if (this.#nextIn <= 0 && this.#streaks.length === 0) this.#spawn(view);
    if (this.#nextIn <= 0) this.#nextIn = this.#gap();
    for (const streak of this.#streaks) streak.age += seconds;
    this.#streaks = this.#streaks.filter((streak) => streak.age < LIFE);
  }

  /** Các vệt đang hiện, đã tính sẵn hai đầu và độ sáng để vẽ. */
  get lines(): StreakLine[] {
    return this.#streaks.map((streak) => {
      const gone = (streak.age / LIFE) * streak.reach;
      const head = { x: streak.x + streak.dx * gone, y: streak.y + streak.dy * gone };
      const back = TAIL * streak.reach;
      return {
        head,
        tail: { x: head.x - streak.dx * back, y: head.y - streak.dy * back },
        alpha: brightnessAt(streak.age),
      };
    });
  }
}
