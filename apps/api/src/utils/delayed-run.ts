/** Hẹn chạy một việc sau một khoảng. Đang hẹn rồi thì gọi thêm không dời giờ. Không giữ máy chủ thức. */
export class DelayedRun {
  readonly #delayMs: number;
  readonly #run: () => void;
  #timer: NodeJS.Timeout | null = null;

  constructor(delayMs: number, run: () => void) {
    this.#delayMs = delayMs;
    this.#run = run;
  }

  start(): void {
    this.#timer ??= setTimeout(() => {
      this.#timer = null;
      this.#run();
    }, this.#delayMs).unref();
  }

  cancel(): void {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
  }
}
