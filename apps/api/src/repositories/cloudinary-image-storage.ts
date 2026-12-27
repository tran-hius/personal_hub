import { createHash } from 'node:crypto';
import type { ImageStorage, StoredImage, UploadPermission } from '../interfaces/image-storage.ts';

export type CloudinaryAccount = { cloudName: string; apiKey: string; apiSecret: string };

const FOLDER = 'personal-hub';
const ALLOWED_FORMATS = 'jpg,png,webp,gif';
/** Cloudinary chấp nhận một chữ ký trong một giờ. */
const SIGNATURE_MS = 60 * 60_000;
const TIMEOUT_MS = 10_000;
const MEDIA_FILE = new RegExp(`/${FOLDER}/([0-9a-f]{24})(?:\\.[a-z0-9]+)?$`);

type Resource = {
  secure_url: string;
  width: number;
  height: number;
  bytes: number;
  format: string;
};

/** Gọi thẳng API của Cloudinary, không dùng SDK (ADR-035). */
export class CloudinaryImageStorage implements ImageStorage {
  readonly #account: CloudinaryAccount;
  readonly #apiUrl: string;

  constructor(account: CloudinaryAccount) {
    this.#account = account;
    this.#apiUrl = `https://api.cloudinary.com/v1_1/${account.cloudName}`;
  }

  permitUpload(mediaId: string, now: Date): UploadPermission {
    const publicId = `${FOLDER}/${mediaId}`;
    const signed = {
      allowed_formats: ALLOWED_FORMATS,
      // Chữ ký còn hạn cũng không ghi đè được ảnh đã tải lên.
      overwrite: 'false',
      public_id: publicId,
      timestamp: String(Math.floor(now.getTime() / 1000)),
    };
    return {
      publicId,
      uploadUrl: `${this.#apiUrl}/image/upload`,
      fields: { ...signed, api_key: this.#account.apiKey, signature: this.#sign(signed) },
      expiresAt: new Date(now.getTime() + SIGNATURE_MS),
    };
  }

  async find(publicId: string): Promise<StoredImage | null> {
    const response = await this.#call(`/resources/image/upload/${publicId}`);
    if (response.status === 404) return null;
    const resource = (await this.#jsonOf(response)) as Resource;
    const { secure_url: url, width, height, bytes, format } = resource;
    return { url, width, height, bytes, format };
  }

  async delete(publicId: string): Promise<void> {
    // `invalidate` để bản lưu tạm trên mạng phân phối cũng mất.
    const body = new URLSearchParams({ public_id: publicId, invalidate: 'true' });
    const response = await this.#call('/image/destroy', { method: 'POST', body });
    const { result } = (await this.#jsonOf(response)) as { result?: string };
    if (result !== 'ok' && result !== 'not found') throw new Error('Cloudinary không xóa được ảnh');
  }

  mediaIdOf(url: string): string | null {
    if (!URL.canParse(url)) return null;
    const { origin, pathname } = new URL(url);
    const isOwn =
      origin === 'https://res.cloudinary.com' &&
      pathname.startsWith(`/${this.#account.cloudName}/image/upload/`);
    return isOwn ? (MEDIA_FILE.exec(pathname)?.[1] ?? null) : null;
  }

  /** Các tham số xếp theo tên, nối bằng `&`, rồi thêm khóa bí mật vào cuối. */
  #sign(parameters: Record<string, string>): string {
    const text = Object.entries(parameters)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([name, value]) => `${name}=${value}`)
      .join('&');
    return createHash('sha256')
      .update(text + this.#account.apiSecret)
      .digest('hex');
  }

  #call(path: string, init: RequestInit = {}): Promise<Response> {
    const { apiKey, apiSecret } = this.#account;
    const credentials = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
    return fetch(this.#apiUrl + path, {
      ...init,
      headers: { Authorization: `Basic ${credentials}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }

  /** Chỉ báo mã HTTP, vì nội dung lỗi của Cloudinary có thể nhắc lại thông tin tài khoản. */
  #jsonOf(response: Response): Promise<unknown> {
    if (!response.ok) throw new Error(`Cloudinary trả lỗi HTTP ${response.status}`);
    return response.json();
  }
}
