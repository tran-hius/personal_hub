/** Đếm số lần gọi theo từng khoảng thời gian cố định. Sang khoảng mới thì quên hết, nên bộ nhớ không phình mãi. */
export class FixedWindowCounter {
  readonly #windowMs: number;
  readonly #maxKeys: number;
  #windowStart = 0;
  #counts = new Map<string, number>();

  /** Đã có `maxKeys` khóa thì khóa mới bị coi như đã vượt mọi giới hạn, tới hết khoảng thời gian. */
  constructor(windowMs: number, maxKeys = Infinity) {
    this.#windowMs = windowMs;
    this.#maxKeys = maxKeys;
  }

  hit(key: string, now: Date): { count: number; resetInMs: number } {
    const time = now.getTime();
    const windowStart = time - (time % this.#windowMs);
    if (windowStart !== this.#windowStart) {
      this.#windowStart = windowStart;
      this.#counts = new Map();
    }

    const resetInMs = windowStart + this.#windowMs - time;
    const previous = this.#counts.get(key);
    if (previous === undefined && this.#counts.size >= this.#maxKeys)
      return { count: Infinity, resetInMs };
    const count = (previous ?? 0) + 1;
    this.#counts.set(key, count);
    return { count, resetInMs };
  }
}
