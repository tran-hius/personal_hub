import { createHmac, hkdfSync, randomBytes } from 'node:crypto';
import { RECOVERY_CODE_LENGTH } from '@personal-hub/shared';
import { toBase32 } from './base32.ts';

const COUNT = 10;

/** Mã dự phòng dùng một lần. Chỉ lưu bản băm có khóa, nên lộ database cũng không đọc được mã. */
export class RecoveryCodes {
  readonly #hashKey: Buffer;

  constructor(secret: string) {
    this.#hashKey = Buffer.from(hkdfSync('sha256', secret, '', 'recovery-code', 32));
  }

  create(): { recoveryCodes: string[]; recoveryHashes: string[] } {
    const codes = Array.from({ length: COUNT }, () =>
      toBase32(randomBytes(RECOVERY_CODE_LENGTH)).slice(0, RECOVERY_CODE_LENGTH),
    );
    return {
      // Gạch ở giữa cho dễ đọc và dễ chép tay.
      recoveryCodes: codes.map((code) => `${code.slice(0, 5)}-${code.slice(5)}`),
      recoveryHashes: codes.map((code) => this.hash(code)),
    };
  }

  hash(code: string): string {
    return createHmac('sha256', this.#hashKey).update(code).digest('base64url');
  }
}
