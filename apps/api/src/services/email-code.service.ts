import { createHmac, hkdfSync, randomInt } from 'node:crypto';
import { SITE_NAME } from '@personal-hub/shared';
import type { EmailCodeSlot } from '../entities/admin.ts';
import type {
  AttemptPolicy,
  AuthAttemptRepository,
} from '../interfaces/auth-attempt-repository.ts';
import type { EmailCodeRepository } from '../interfaces/email-code-repository.ts';
import type { MailSender } from '../interfaces/mail-sender.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';

const MINUTE_MS = 60_000;
const LIFETIME_MINUTES = 10;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** Đủ cho người gõ nhầm vài lần, và không ai làm ngập được hộp thư. */
const HOURLY: AttemptPolicy = { limit: 5, windowMs: HOUR_MS, blockMs: [HOUR_MS] };
/** Dịch vụ email chỉ cho gửi 100 thư mỗi ngày, mà cảnh báo bảo mật cũng gửi qua đó. */
const DAILY: AttemptPolicy = { limit: 20, windowMs: DAY_MS, blockMs: [DAY_MS] };

const NOT_YOU = {
  signingIn:
    "If you didn't just ask for this, someone knows your password. They can't get in without this code, but change your password now.",
  signedIn:
    "If you didn't just ask for this, someone is signed in to your admin pages. Sign out your other devices and change your password now.",
};

/** Ai đang xin mã. Mỗi người một phần đếm riêng, nên người lạ không dùng hết lượt của chủ trang. */
type Lane = {
  key: string;
  slot: EmailCodeSlot;
  policies: AttemptPolicy[];
  warning: string;
};
export const OWNER_LANE: Lane = {
  key: 'owner',
  slot: 'known',
  policies: [HOURLY],
  warning: NOT_YOU.signedIn,
};
/** `device` là `null` khi máy này chưa từng đăng nhập đúng. */
export const slotOf = (device: string | null): EmailCodeSlot =>
  device === null ? 'strangers' : 'known';
export const laneOf = (device: string | null): Lane => ({
  key: device === null ? 'strangers' : `device:${device}`,
  slot: slotOf(device),
  policies: device === null ? [HOURLY, DAILY] : [HOURLY],
  warning: NOT_YOU.signingIn,
});

type Dependencies = {
  emailCodes: EmailCodeRepository;
  authAttempts: AuthAttemptRepository;
  /** `null` là chưa cài email. */
  mailer: MailSender | null;
  clock: Clock;
  secret: string;
};

const messageWith = (code: string, warning: string) => ({
  subject: `[${SITE_NAME}] Your sign-in code`,
  text: [
    'Your code is:',
    code,
    `It works once, for ${LIFETIME_MINUTES} minutes. Never give it to anyone.`,
    warning,
  ].join('\n\n'),
});

const keyOf = (lane: string, { windowMs }: AttemptPolicy) => `email-code:${windowMs}:${lane}`;

/** Mã 6 số gửi tới đúng một địa chỉ của chủ trang, đặt sẵn trên máy chủ. */
export class EmailCodeService {
  readonly #dependencies: Dependencies;
  readonly #hashKey: Buffer;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
    this.#hashKey = Buffer.from(hkdfSync('sha256', dependencies.secret, '', 'email-code', 32));
  }

  get isAvailable(): boolean {
    return this.#dependencies.mailer !== null;
  }

  async send(lane: Lane): Promise<void> {
    const { emailCodes, authAttempts, mailer, clock } = this.#dependencies;
    if (!mailer) throw new AppError('EMAIL_NOT_CONFIGURED');

    for (const policy of lane.policies) await this.#countSending(lane.key, policy);
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    try {
      await mailer.send(messageWith(code, lane.warning));
    } catch (cause) {
      // Lỗi của dịch vụ email thì không trừ lượt của chủ trang.
      if (lane.slot === 'known') await authAttempts.clear(keyOf(lane.key, HOURLY));
      throw Object.assign(new AppError('UPSTREAM_FAILED'), { cause });
    }
    // Thay mã cũ sau khi thư đã đi, để gửi hỏng thì mã nhận trước đó vẫn dùng được.
    const expiresAt = new Date(clock().getTime() + LIFETIME_MINUTES * MINUTE_MS);
    await emailCodes.save(lane.slot, { hash: this.#hash(code), expiresAt });
  }

  /** Đăng nhập được rồi thì các lần xin mã trước đó là của chính chủ, nên không tính nữa. */
  async forgive(device: string | null): Promise<void> {
    const { key, policies } = laneOf(device);
    for (const policy of policies) await this.#dependencies.authAttempts.clear(keyOf(key, policy));
  }

  use(slot: EmailCodeSlot, code: string): Promise<boolean> {
    const { emailCodes, clock } = this.#dependencies;
    return emailCodes.use(slot, this.#hash(code), clock());
  }

  async #countSending(lane: string, policy: AttemptPolicy): Promise<void> {
    const { authAttempts, clock } = this.#dependencies;
    const now = clock();
    const reservation = await authAttempts.reserve(keyOf(lane, policy), now, policy);
    if (reservation.allowed) return;
    const waitMs = reservation.retryAt.getTime() - now.getTime();
    throw new AppError('RATE_LIMITED', { retryAfterSeconds: Math.ceil(waitMs / 1000) });
  }

  #hash(code: string): string {
    return createHmac('sha256', this.#hashKey).update(code).digest('base64url');
  }
}
