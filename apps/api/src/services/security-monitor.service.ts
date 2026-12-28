import type { AlertKind } from '@personal-hub/shared';
import { ALERT_RULES } from '../entities/security-alert.ts';
import type { Logger } from '../interfaces/logger.ts';
import type { SecurityCountRepository } from '../interfaces/security-count-repository.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { Clock } from '../types/clock.ts';
import { DelayedRun } from '../utils/delayed-run.ts';
import { FixedWindowCounter } from '../utils/fixed-window-counter.ts';
import type { AlertRecorder } from './alert-recorder.service.ts';
import { EventBatch } from './event-batch.ts';

const MINUTE_MS = 60_000;

type Dependencies = {
  recorder: AlertRecorder;
  counts: SecurityCountRepository;
  clock: Clock;
  logger: Logger;
};

/** Mỗi loại một bộ đếm, vì mỗi loại có khoảng thời gian riêng. Trả về số lần đã thấy trong khoảng hiện tại. */
function countersByKind(): (kind: AlertKind, now: Date) => number {
  const counters = new Map<AlertKind, FixedWindowCounter>();
  return (kind, now) => {
    const counter = counters.get(kind) ?? new FixedWindowCounter(ALERT_RULES[kind].windowMs);
    counters.set(kind, counter);
    return counter.hit('', now).count;
  };
}

/**
 * Đếm chuyện bất thường trong bộ nhớ, đủ ngưỡng mới ghi database. Đang bị gọi dồn thì mỗi phút cũng chỉ ghi một lần,
 * và cùng một chuyện trong một giờ nằm chung một thông báo, nên kẻ tấn công không làm đầy database được.
 */
export class SecurityMonitor implements SecurityEvents {
  readonly #dependencies: Dependencies;
  readonly #seen = countersByKind();
  #batch = new EventBatch();
  readonly #later = new DelayedRun(MINUTE_MS, () => void this.flush());
  #saving: Promise<void> = Promise.resolve();

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  note(kind: AlertKind): void {
    const { threshold, isSeparate, countsAs } = ALERT_RULES[kind];
    if (countsAs) this.#batch.counts[countsAs] += 1;

    const seen = this.#seen(kind, this.#dependencies.clock());
    const isFirst = seen === threshold;
    if (seen >= threshold) this.#batch.report(kind, isFirst ? threshold : 1);
    if (isFirst || isSeparate) void this.flush();
    else this.#later.start();
  }

  /** Ghi những gì đang giữ trong bộ nhớ. Gọi trước khi máy chủ dừng. Không bao giờ ném lỗi. */
  flush(): Promise<void> {
    this.#later.cancel();
    const batch = this.#batch;
    this.#batch = new EventBatch();
    // Lần lượt từng lượt ghi, để hai lượt sát nhau không cùng tạo một thông báo.
    this.#saving = this.#saving.then(() => this.#save(batch));
    return this.#saving;
  }

  async #save({ reports, counts }: EventBatch): Promise<void> {
    const { recorder, counts: repository, clock } = this.#dependencies;
    for (const [kind, times] of reports)
      await recorder.record(kind, times).catch((error: unknown) => {
        this.#keep(error, (batch) => {
          batch.report(kind, times);
        });
      });
    if (Object.values(counts).every((count) => count === 0)) return;
    await repository.add(clock(), counts).catch((error: unknown) => {
      this.#keep(error, (batch) => {
        batch.count(counts);
      });
    });
  }

  /** Database hỏng thì giữ lại để phút sau ghi tiếp, vì lúc hỏng chính là lúc cần thông báo nhất. */
  #keep(error: unknown, putBack: (batch: EventBatch) => void): void {
    this.#dependencies.logger.error(
      { err: error },
      'không ghi được thông báo bảo mật, lát nữa ghi lại',
    );
    putBack(this.#batch);
    this.#later.start();
  }
}
