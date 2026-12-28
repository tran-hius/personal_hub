import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
import type { KnownDeviceRepository } from '../interfaces/known-device-repository.ts';
import type { Clock } from '../types/clock.ts';
import { createToken, hashToken } from '../utils/random-token.ts';

export const KNOWN_DEVICE_SECONDS = 180 * 24 * 60 * 60;
const MAX_DEVICES = 10;

/**
 * Nhận ra trình duyệt từng đăng nhập đúng, để người lạ dò mật khẩu không làm chủ trang bị khóa theo.
 * Cách làm theo "device cookies" của OWASP. Database chỉ giữ bản băm.
 */
export class KnownDeviceService {
  readonly #devices: KnownDeviceRepository;
  readonly #clock: Clock;
  readonly #signingKey: Buffer;

  constructor(devices: KnownDeviceRepository, clock: Clock, secret: string) {
    this.#devices = devices;
    this.#clock = clock;
    this.#signingKey = Buffer.from(hkdfSync('sha256', secret, '', 'known-device', 32));
  }

  /**
   * Khóa đếm của một mã do chính máy chủ này cấp, dù đã bị quên hay chưa. Không đọc database, nên dùng được
   * trước bước giới hạn số lần gọi. Muốn biết có phải thiết bị quen không thì dùng `recognize`.
   */
  readSigned(token: string): string | null {
    // So cả mã, để không thêm được chữ nào vào sau một mã thật mà vẫn được coi là đúng.
    const [id = ''] = token.split('.');
    const [sent, expected] = [Buffer.from(token), Buffer.from(this.#signed(id))];
    const isGenuine = sent.length === expected.length && timingSafeEqual(sent, expected);
    return isGenuine ? hashToken(token) : null;
  }

  /** Trả về khóa của thiết bị để đếm riêng, hoặc `null` nếu là thiết bị lạ. */
  async recognize(token: string | null): Promise<string | null> {
    const tokenHash = token && this.readSigned(token);
    if (!tokenHash) return null;
    return (await this.#devices.isKnown(tokenHash, this.#clock())) ? tokenHash : null;
  }

  /** Gọi khi người dùng vừa chứng minh được mình là chủ trang. Thiết bị đã quen thì giữ mã cũ. */
  async remember(current: string | null): Promise<string> {
    const token = current !== null && (await this.recognize(current)) ? current : this.#create();
    const lastUsedAt = this.#clock();
    const expiresAt = new Date(lastUsedAt.getTime() + KNOWN_DEVICE_SECONDS * 1000);
    await this.#devices.save({ tokenHash: hashToken(token), lastUsedAt, expiresAt }, MAX_DEVICES);
    return token;
  }

  #create(): string {
    return this.#signed(createToken());
  }

  #signed(id: string): string {
    const signature = createHmac('sha256', this.#signingKey).update(id).digest('base64url');
    return `${id}.${signature}`;
  }
}
