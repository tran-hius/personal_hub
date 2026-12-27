type Limits = { maxRunning: number; maxWaiting: number };

/** Giới hạn số việc nặng chạy cùng lúc. Việc đến sau phải xếp hàng, hàng đầy thì bị từ chối ngay. */
export class ConcurrencyLimiter {
  readonly #limits: Limits;
  readonly #waiting: (() => void)[] = [];
  #running = 0;

  constructor(limits: Limits) {
    this.#limits = limits;
  }

  get isFull(): boolean {
    return (
      this.#running >= this.#limits.maxRunning && this.#waiting.length >= this.#limits.maxWaiting
    );
  }

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.isFull) throw new Error('Hàng đợi đã đầy, cần kiểm tra isFull trước');
    if (this.#running >= this.#limits.maxRunning) {
      // Việc xong sẽ nhường thẳng chỗ cho việc đầu hàng, nên không tăng #running ở nhánh này.
      await new Promise<void>((resolve) => this.#waiting.push(resolve));
    } else {
      this.#running++;
    }

    try {
      return await task();
    } finally {
      const next = this.#waiting.shift();
      if (next) next();
      else this.#running--;
    }
  }
}
