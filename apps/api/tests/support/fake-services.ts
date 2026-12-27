import type { ImageStorage, StoredImage } from '../../src/interfaces/image-storage.ts';
import type { SitePublisher } from '../../src/interfaces/site-publisher.ts';

const BASE_URL = 'https://res.cloudinary.com/thu/image/upload/v1/personal-hub/';

/** Nơi lưu ảnh giả. `upload` thay cho việc trình duyệt tải ảnh lên. */
export class FakeImageStorage implements ImageStorage {
  readonly images = new Map<string, StoredImage>();
  isDown = false;

  upload(mediaId: string, change: Partial<StoredImage> = {}): void {
    const image = { url: this.urlOf(mediaId), width: 800, height: 600, bytes: 1000, format: 'png' };
    this.images.set(`personal-hub/${mediaId}`, { ...image, ...change });
  }

  urlOf = (mediaId: string) => `${BASE_URL}${mediaId}.png`;

  permitUpload = (mediaId: string, now: Date) => ({
    publicId: `personal-hub/${mediaId}`,
    uploadUrl: 'https://api.cloudinary.com/v1_1/thu/image/upload',
    fields: { public_id: `personal-hub/${mediaId}`, signature: 'chữ ký' },
    expiresAt: new Date(now.getTime() + 60 * 60_000),
  });

  find = (publicId: string) => this.#answer(() => this.images.get(publicId) ?? null);

  delete = (publicId: string) => this.#answer(() => void this.images.delete(publicId));

  mediaIdOf = (url: string) =>
    url.startsWith(BASE_URL) ? url.slice(BASE_URL.length).replace('.png', '') : null;

  #answer<T>(value: () => T): Promise<T> {
    return this.isDown ? Promise.reject(new Error('mất kết nối')) : Promise.resolve(value());
  }
}

/** Nơi đăng web giả. Test tự đặt `version` khi muốn coi như trang đã tạo xong. */
export class FakeSitePublisher implements SitePublisher {
  version: number | null = null;
  requests = 0;
  rejection: string | null = null;

  requestBuild = () => {
    this.requests++;
    return this.rejection ? Promise.reject(new Error(this.rejection)) : Promise.resolve();
  };

  publishedVersion = () => Promise.resolve(this.version);
}
