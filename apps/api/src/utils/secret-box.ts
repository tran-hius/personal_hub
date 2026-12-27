import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;

/**
 * Mã hóa một bí mật trước khi ghi vào database. Khóa mã hóa sinh từ khóa trong `.env`,
 * nên chỉ có bản sao của database thì không đọc được gì.
 */
export class SecretBox {
  readonly #key: Buffer;

  constructor(secret: string, purpose: string) {
    this.#key = Buffer.from(hkdfSync('sha256', secret, '', purpose, 32));
  }

  seal(text: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.#key, iv);
    const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
  }

  /** `null` khi khóa trong `.env` đã đổi hoặc dữ liệu bị sửa. */
  open(sealed: string): string | null {
    try {
      const data = Buffer.from(sealed, 'base64url');
      const bodyStart = IV_BYTES + TAG_BYTES;
      const decipher = createDecipheriv(ALGORITHM, this.#key, data.subarray(0, IV_BYTES), {
        authTagLength: TAG_BYTES,
      });
      decipher.setAuthTag(data.subarray(IV_BYTES, bodyStart));
      return decipher.update(data.subarray(bodyStart), undefined, 'utf8') + decipher.final('utf8');
    } catch {
      return null;
    }
  }
}
