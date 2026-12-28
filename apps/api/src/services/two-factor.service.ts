import { createHmac, hkdfSync, randomBytes } from 'node:crypto';
import { RECOVERY_CODE_LENGTH, SITE_NAME, type TwoFactorSetup } from '@personal-hub/shared';
import type { Admin, TwoFactor } from '../entities/admin.ts';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { toBase32 } from '../utils/base32.ts';
import { SecretBox } from '../utils/secret-box.ts';
import { createSecret, matchingStep } from '../utils/totp.ts';
import type { AttemptLimit } from './password-guard.service.ts';

const RECOVERY_CODES = 10;
/** Trong 5 lượt thì báo từ lần sai thứ ba, để chính chủ gõ nhầm một hai lần không bị làm phiền. */
const ALERT_AT_ATTEMPTS_LEFT = 2;

type Dependencies = {
  admins: AdminRepository;
  events: SecurityEvents;
  clock: Clock;
  /** Khóa của máy chủ. Đổi khóa này thì phải tắt 2 lớp bằng lệnh rồi bật lại. */
  secret: string;
};
type FreshCodes = { recoveryCodes: string[]; recoveryHashes: string[] };

/** Lớp thứ hai khi đăng nhập: mã 6 số của ứng dụng xác thực, và mã dự phòng dùng một lần. */
export class TwoFactorService {
  readonly #dependencies: Dependencies;
  readonly #box: SecretBox;
  readonly #hashKey: Buffer;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
    this.#box = new SecretBox(dependencies.secret, 'two-factor');
    this.#hashKey = Buffer.from(hkdfSync('sha256', dependencies.secret, '', 'recovery-code', 32));
  }

  /** Khóa mới để hiện mã QR. Chưa lưu gì, chủ trang phải nhập đúng một mã thì mới bật. */
  begin(): TwoFactorSetup {
    const secret = createSecret();
    return { secret, uri: `otpauth://totp/${SITE_NAME}?secret=${secret}&issuer=${SITE_NAME}` };
  }

  /** `null` nếu mã không khớp với khóa. */
  create(secret: string, code: string): { twoFactor: TwoFactor; recoveryCodes: string[] } | null {
    const now = this.#dependencies.clock();
    const lastStep = matchingStep(secret, code, now);
    if (lastStep === null) return null;
    const { recoveryCodes, recoveryHashes } = this.createCodes();
    const sealedSecret = this.#box.seal(secret);
    return { twoFactor: { sealedSecret, recoveryHashes, lastStep, enabledAt: now }, recoveryCodes };
  }

  createCodes(): FreshCodes {
    const codes = Array.from({ length: RECOVERY_CODES }, () =>
      toBase32(randomBytes(RECOVERY_CODE_LENGTH)).slice(0, RECOVERY_CODE_LENGTH),
    );
    return {
      // Gạch ở giữa cho dễ đọc và dễ chép tay.
      recoveryCodes: codes.map((code) => `${code.slice(0, 5)}-${code.slice(5)}`),
      recoveryHashes: codes.map((code) => this.#hash(code)),
    };
  }

  /** Chưa bật thì cho qua. Chỉ gọi sau khi mật khẩu đã đúng, để người lạ không biết có bật hay không. */
  async verify({ twoFactor }: Admin, code: string | undefined, limit: AttemptLimit): Promise<void> {
    if (!twoFactor) return;
    if (code === undefined) throw new AppError('TWO_FACTOR_REQUIRED');

    const attemptsLeft = await limit.reserve();
    if (!(await this.#use(twoFactor, code))) {
      // Dựa vào bộ đếm trong database, vì máy chủ hay ngủ nên không nhớ được các lần sai rải rác.
      if (attemptsLeft <= ALERT_AT_ATTEMPTS_LEFT) this.#dependencies.events.note('wrong_codes');
      throw new AppError('TWO_FACTOR_INCORRECT', { attemptsLeft });
    }
    await limit.succeed();
  }

  /** Database quyết định mã còn dùng được không, để hai request cùng lúc không dùng chung một mã. */
  async #use({ sealedSecret }: TwoFactor, code: string): Promise<boolean> {
    const { admins, clock } = this.#dependencies;
    if (code.length === RECOVERY_CODE_LENGTH) return admins.useRecoveryHash(this.#hash(code));
    const secret = this.#box.open(sealedSecret);
    const step = secret === null ? null : matchingStep(secret, code, clock());
    return step !== null && admins.useStep(step);
  }

  #hash(code: string): string {
    return createHmac('sha256', this.#hashKey).update(code).digest('base64url');
  }
}
