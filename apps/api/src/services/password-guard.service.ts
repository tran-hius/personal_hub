import type {
  AttemptPolicy,
  AuthAttemptRepository,
} from '../interfaces/auth-attempt-repository.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const QUARTER_HOUR_MS = 15 * MINUTE_MS;

/** Mức giới hạn, theo mục 6 của docs/API_CONTRACT.md. */
const NETWORK: AttemptPolicy = {
  limit: 5,
  windowMs: QUARTER_HOUR_MS,
  blockMs: [QUARTER_HOUR_MS, HOUR_MS, 6 * HOUR_MS, 24 * HOUR_MS],
};
const DEVICE: AttemptPolicy = { ...NETWORK, blockMs: [QUARTER_HOUR_MS, HOUR_MS] };
const STRANGERS: AttemptPolicy = { limit: 30, windowMs: HOUR_MS, blockMs: [HOUR_MS] };
/** Lần sai được nhớ cả ngày, nếu không thì gõ hai mã rồi nghỉ 15 phút là dò được mãi mà không bị khóa. */
const CODE: AttemptPolicy = { ...NETWORK, windowMs: 24 * HOUR_MS };
const CODE_DEVICE: AttemptPolicy = { ...DEVICE, windowMs: 24 * HOUR_MS };
const OWNER: AttemptPolicy = { ...NETWORK, blockMs: [QUARTER_HOUR_MS] };
/** Mọi thiết bị lạ dùng chung một bộ đếm, nên đổi địa chỉ mạng liên tục cũng không thử thêm được. */
const STRANGERS_KEY = 'login-strangers';

/** Cách đếm lượt cho một lần nhập mật khẩu. */
export type AttemptLimit = {
  /** Thiết bị quen và người đã đăng nhập xếp hàng riêng, để người lạ không chiếm hết chỗ. */
  isTrusted: boolean;
  /** Trừ một lượt, trả về số lượt còn lại. Hết lượt thì ném `TOO_MANY_ATTEMPTS`. */
  reserve(): Promise<number>;
  /** Gọi khi mật khẩu đúng. */
  succeed(): Promise<void>;
};

/** Quyết định ai được thử mật khẩu thêm lần nữa. */
export class PasswordGuard {
  readonly #attempts: AuthAttemptRepository;
  readonly #clock: Clock;
  readonly #events: SecurityEvents;

  constructor(attempts: AuthAttemptRepository, clock: Clock, events: SecurityEvents) {
    this.#attempts = attempts;
    this.#clock = clock;
    this.#events = events;
  }

  /** `device` là khóa của thiết bị quen, `null` nếu là thiết bị lạ. */
  forLogin(network: string, device: string | null): AttemptLimit {
    if (device !== null) return this.#trusted(`login-device:${device}`, DEVICE);

    const key = `login:${network}`;
    return {
      isTrusted: false,
      reserve: async () => {
        // Xem trước bộ đếm chung, để lúc nó đã đầy thì người mới tới không bị trừ lượt riêng.
        await this.#assertStrangersAllowed();
        const attemptsLeft = await this.#reserve(key, NETWORK);
        // Đếm chung sau cùng, để một địa chỉ đã bị khóa không dùng hết lượt của mọi người.
        const strangersLeft = await this.#reserve(STRANGERS_KEY, STRANGERS);
        if (strangersLeft === 0) this.#events.note('password_guessing');
        return attemptsLeft;
      },
      // Không xóa bộ đếm chung, vì người khác có thể vẫn đang dò.
      succeed: () => this.#attempts.clear(key),
    };
  }

  /**
   * Lượt thử mã của lớp thứ hai. Ai tới được đây cũng đã biết mật khẩu, nên mọi máy lạ dùng chung một bộ đếm,
   * nếu không đổi địa chỉ mạng liên tục là thử được hết một triệu mã.
   */
  forCode(device: string | null): AttemptLimit {
    if (device !== null) return this.#trusted(`code-device:${device}`, CODE_DEVICE);
    return this.#trusted('code-strangers', CODE);
  }

  /** Người đã đăng nhập phải nhập lại mật khẩu cho một việc quan trọng. */
  forOwner(task: string): AttemptLimit {
    return this.#trusted(task, OWNER);
  }

  #trusted(key: string, policy: AttemptPolicy): AttemptLimit {
    return {
      isTrusted: true,
      reserve: () => this.#reserve(key, policy),
      succeed: () => this.#attempts.clear(key),
    };
  }

  async #assertStrangersAllowed(): Promise<void> {
    const now = this.#clock();
    const retryAt = await this.#attempts.blockedUntil(STRANGERS_KEY, now, STRANGERS.limit);
    if (!retryAt) return;
    this.#events.note('password_guessing');
    throw blocked(retryAt, now);
  }

  async #reserve(key: string, policy: AttemptPolicy): Promise<number> {
    const now = this.#clock();
    const reservation = await this.#attempts.reserve(key, now, policy);
    if (reservation.allowed) return reservation.attemptsLeft;
    throw blocked(reservation.retryAt, now);
  }
}

const blocked = (retryAt: Date, now: Date) =>
  new AppError('TOO_MANY_ATTEMPTS', {
    retryAfterSeconds: Math.ceil((retryAt.getTime() - now.getTime()) / 1000),
  });
