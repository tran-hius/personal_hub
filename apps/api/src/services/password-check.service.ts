import type { Admin } from '../entities/admin.ts';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { AuthAttemptRepository } from '../interfaces/auth-attempt-repository.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { ConcurrencyLimiter } from '../utils/concurrency-limiter.ts';
import { hashPassword, verifyPassword } from '../utils/password-hash.ts';

const POLICY = { limit: 5, windowMs: 15 * 60_000 };
/** Mỗi lần so mật khẩu tốn 19 MiB, mà máy chủ miễn phí chỉ có 512 MB. */
const HASHING_LIMITS = { maxRunning: 2, maxWaiting: 20 };
const BUSY_RETRY_SECONDS = 5;

type PasswordAttempt = {
  /** Mỗi việc cần mật khẩu dùng một khóa riêng, nên sai ở chỗ này không khóa chỗ kia. */
  attemptKey: string;
  password: string;
  username?: string;
};
export type PasswordCheckResult = { admin: Admin } | { admin: null; attemptsLeft: number };

/** So mật khẩu kèm giới hạn 5 lần sai, dùng chung cho đăng nhập và xác nhận xóa hẳn. */
export class PasswordCheckService {
  readonly #admins: AdminRepository;
  readonly #attempts: AuthAttemptRepository;
  readonly #clock: Clock;
  readonly #hashing = new ConcurrencyLimiter(HASHING_LIMITS);
  #decoyHash: Promise<string> | null = null;

  constructor(admins: AdminRepository, attempts: AuthAttemptRepository, clock: Clock) {
    this.#admins = admins;
    this.#attempts = attempts;
    this.#clock = clock;
  }

  async check(attempt: PasswordAttempt): Promise<PasswordCheckResult> {
    if (this.#hashing.isFull) {
      throw new AppError('RATE_LIMITED', { retryAfterSeconds: BUSY_RETRY_SECONDS });
    }
    return this.#hashing.run(() => this.#check(attempt));
  }

  async #check({ attemptKey, password, username }: PasswordAttempt): Promise<PasswordCheckResult> {
    // Trừ lượt trước khi so mật khẩu. So trước rồi mới đếm thì gửi cùng lúc sẽ thử được vô hạn lần.
    const attemptsLeft = await this.#reserveAttempt(attemptKey);
    const admin = await this.#admins.find();
    // Luôn so mật khẩu, kể cả khi sai tên, để thời gian trả lời không cho biết tên nào đúng.
    const passwordMatches = await verifyPassword(
      password,
      admin?.passwordHash ?? (await this.#decoy()),
    );
    const usernameMatches = username === undefined || username === admin?.username;
    if (!admin || !passwordMatches || !usernameMatches) return { admin: null, attemptsLeft };

    await this.#attempts.clear(attemptKey);
    return { admin };
  }

  async #reserveAttempt(attemptKey: string): Promise<number> {
    const now = this.#clock();
    const reservation = await this.#attempts.reserve(attemptKey, now, POLICY);
    if (reservation.allowed) return reservation.attemptsLeft;

    const retryAfterSeconds = Math.ceil((reservation.retryAt.getTime() - now.getTime()) / 1000);
    throw new AppError('TOO_MANY_ATTEMPTS', { retryAfterSeconds });
  }

  #decoy(): Promise<string> {
    this.#decoyHash ??= hashPassword('không có tài khoản');
    return this.#decoyHash;
  }
}
