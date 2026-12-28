import { RECOVERY_CODE_LENGTH, SITE_NAME, type TwoFactorSetup } from '@personal-hub/shared';
import type { Admin, EmailCodeSlot, TwoFactor } from '../entities/admin.ts';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { RecoveryCodes } from '../utils/recovery-codes.ts';
import { SecretBox } from '../utils/secret-box.ts';
import { createSecret, matchingStep } from '../utils/totp.ts';
import type { EmailCodeService } from './email-code.service.ts';
import type { AttemptLimit } from './password-guard.service.ts';

/** Trong 5 lượt thì báo từ lần sai thứ ba, để chính chủ gõ nhầm một hai lần không bị làm phiền. */
const ALERT_AT_ATTEMPTS_LEFT = 2;

type Dependencies = {
  admins: AdminRepository;
  emailCodes: EmailCodeService;
  events: SecurityEvents;
  clock: Clock;
  /** Khóa của máy chủ. Đổi khóa này thì phải tắt 2 lớp bằng lệnh rồi bật lại. */
  secret: string;
};
type TurnedOn = { twoFactor: TwoFactor; recoveryCodes: string[] };
type Attempt = { code: string | undefined; limit: AttemptLimit; slot: EmailCodeSlot };

/** Lớp thứ hai khi đăng nhập: mã của ứng dụng xác thực, mã qua email, hoặc mã dự phòng dùng một lần. */
export class TwoFactorService {
  readonly #dependencies: Dependencies;
  readonly #box: SecretBox;
  readonly recovery: RecoveryCodes;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
    this.#box = new SecretBox(dependencies.secret, 'two-factor');
    this.recovery = new RecoveryCodes(dependencies.secret);
  }

  /** Khóa mới để hiện mã QR. Chưa lưu gì, chủ trang phải nhập đúng một mã thì mới bật. */
  begin(): TwoFactorSetup {
    const secret = createSecret();
    return { secret, uri: `otpauth://totp/${SITE_NAME}?secret=${secret}&issuer=${SITE_NAME}` };
  }

  /** Bật bằng ứng dụng. `null` nếu mã không khớp với khóa. */
  createWithApp(secret: string, code: string): TurnedOn | null {
    const lastStep = matchingStep(secret, code, this.#dependencies.clock());
    return lastStep === null ? null : this.#create(this.#box.seal(secret), lastStep);
  }

  /** Bật chỉ bằng email. `null` nếu mã sai hoặc hết hạn. */
  async createWithEmail(code: string): Promise<TurnedOn | null> {
    return (await this.#dependencies.emailCodes.use('known', code)) ? this.#create(null, 0) : null;
  }

  /** Chưa bật thì cho qua. Chỉ gọi sau khi mật khẩu đã đúng, để người lạ không biết có bật hay không. */
  async verify({ twoFactor }: Admin, { code, limit, slot }: Attempt): Promise<void> {
    if (!twoFactor) return;
    if (code === undefined) {
      const hasEmail = this.#dependencies.emailCodes.isAvailable;
      throw new AppError('TWO_FACTOR_REQUIRED', {
        hasApp: twoFactor.sealedSecret !== null,
        hasEmail,
      });
    }

    const attemptsLeft = await limit.reserve();
    if (!(await this.#use(twoFactor, code, slot))) {
      // Dựa vào bộ đếm trong database, vì máy chủ hay ngủ nên không nhớ được các lần sai rải rác.
      if (attemptsLeft <= ALERT_AT_ATTEMPTS_LEFT) this.#dependencies.events.note('wrong_codes');
      throw new AppError('TWO_FACTOR_INCORRECT', { attemptsLeft });
    }
    await limit.succeed();
  }

  #create(sealedSecret: string | null, lastStep: number): TurnedOn {
    const { recoveryCodes, recoveryHashes } = this.recovery.create();
    const enabledAt = this.#dependencies.clock();
    return { twoFactor: { sealedSecret, recoveryHashes, lastStep, enabledAt }, recoveryCodes };
  }

  /** Database quyết định mã còn dùng được không, để hai request cùng lúc không dùng chung một mã. */
  async #use(twoFactor: TwoFactor, code: string, slot: EmailCodeSlot): Promise<boolean> {
    const { admins, emailCodes } = this.#dependencies;
    if (code.length === RECOVERY_CODE_LENGTH)
      return admins.useRecoveryHash(this.recovery.hash(code));
    return (await this.#useAppCode(twoFactor, code)) || emailCodes.use(slot, code);
  }

  async #useAppCode({ sealedSecret }: TwoFactor, code: string): Promise<boolean> {
    const { admins, clock } = this.#dependencies;
    const secret = sealedSecret === null ? null : this.#box.open(sealedSecret);
    const step = secret === null ? null : matchingStep(secret, code, clock());
    return step !== null && admins.useStep(step);
  }
}
