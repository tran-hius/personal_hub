import type { Admin } from '../entities/admin.ts';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import { AppError } from '../utils/app-error.ts';
import { ConcurrencyLimiter } from '../utils/concurrency-limiter.ts';
import { hashPassword, verifyPassword } from '../utils/password-hash.ts';
import type { AttemptLimit } from './password-guard.service.ts';

/** Mỗi lần so mật khẩu tốn 19 MiB, mà máy chủ miễn phí chỉ có 512 MB. Hai hàng, nên cùng lúc tối đa hai lần so. */
const HASHING_LIMITS = { maxRunning: 1, maxWaiting: 10 };
const BUSY_RETRY_SECONDS = 5;

type PasswordAttempt = { limit: AttemptLimit; password: string; username?: string };
export type PasswordCheckResult = { admin: Admin } | { admin: null; attemptsLeft: number };

/** So mật khẩu, dùng chung cho đăng nhập và xác nhận xóa hẳn. `PasswordGuard` quyết định còn được thử hay không. */
export class PasswordCheckService {
  readonly #admins: AdminRepository;
  readonly #trusted = new ConcurrencyLimiter(HASHING_LIMITS);
  readonly #strangers = new ConcurrencyLimiter(HASHING_LIMITS);
  #decoyHash: Promise<string> | null = null;

  constructor(admins: AdminRepository) {
    this.#admins = admins;
  }

  async check(attempt: PasswordAttempt): Promise<PasswordCheckResult> {
    const queue = attempt.limit.isTrusted ? this.#trusted : this.#strangers;
    if (queue.isFull) {
      throw new AppError('RATE_LIMITED', { retryAfterSeconds: BUSY_RETRY_SECONDS });
    }
    return queue.run(() => this.#check(attempt));
  }

  async #check({ limit, password, username }: PasswordAttempt): Promise<PasswordCheckResult> {
    // Trừ lượt trước khi so mật khẩu. So trước rồi mới đếm thì gửi cùng lúc sẽ thử được vô hạn lần.
    const attemptsLeft = await limit.reserve();
    const admin = await this.#admins.find();
    // Luôn so mật khẩu, kể cả khi sai tên, để thời gian trả lời không cho biết tên nào đúng.
    const passwordMatches = await verifyPassword(
      password,
      admin?.passwordHash ?? (await this.#decoy()),
    );
    const usernameMatches = username === undefined || username === admin?.username;
    if (!admin || !passwordMatches || !usernameMatches) return { admin: null, attemptsLeft };

    await limit.succeed();
    return { admin };
  }

  #decoy(): Promise<string> {
    this.#decoyHash ??= hashPassword('không có tài khoản');
    return this.#decoyHash;
  }
}
