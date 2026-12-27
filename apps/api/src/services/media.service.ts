import type { Media as MediaView, MediaSignatureInput, UploadTicket } from '@personal-hub/shared';
import { isActive, type ActiveMedia, type Media } from '../entities/media.ts';
import type { ImageStorage, StoredImage } from '../interfaces/image-storage.ts';
import type { Logger } from '../interfaces/logger.ts';
import type { MediaRepository } from '../interfaces/media-repository.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_FORMATS = new Set(['jpg', 'png', 'webp', 'gif']);

type Dependencies = {
  media: MediaRepository;
  storage: ImageStorage;
  clock: Clock;
  logger: Logger;
};

export const toMediaView = ({ id, url, alt, width, height }: ActiveMedia): MediaView => ({
  id,
  url,
  alt,
  width,
  height,
});

/** Trình duyệt tải ảnh thẳng lên nơi lưu ảnh. Máy chủ chỉ cấp chữ ký và kiểm tra lại kết quả. */
export class MediaService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async permitUpload({ alt }: MediaSignatureInput): Promise<UploadTicket> {
    const { media, storage, clock } = this.#dependencies;
    const now = clock();
    const id = createId(now);
    const permission = await this.#ask(() => storage.permitUpload(id, now));
    const { publicId, uploadUrl, fields, expiresAt } = permission;
    // Ghi trước khi tải, để ảnh tải lên rồi bỏ dở vẫn được dọn.
    await media.insert({
      id,
      publicId,
      url: null,
      alt,
      width: null,
      height: null,
      state: 'pending',
      lastLinkedAt: now,
      createdAt: now,
    });
    return { mediaId: id, uploadUrl, fields, expiresAt: expiresAt.toISOString() };
  }

  /** Không tin số liệu từ trình duyệt: hỏi thẳng nơi lưu ảnh. */
  async confirm(id: string): Promise<MediaView> {
    const { media, storage, clock } = this.#dependencies;
    const saved = await this.#require(id);
    if (isActive(saved)) return toMediaView(saved);
    if (saved.state === 'deleting') throw new AppError('MEDIA_NOT_READY');

    const stored = await this.#ask(() => storage.find(saved.publicId));
    if (!stored) throw new AppError('MEDIA_NOT_READY');
    assertAcceptable(stored);

    const { url, width, height } = stored;
    await media.activate(id, { url, width, height }, clock());
    const confirmed = await this.#require(id);
    if (!isActive(confirmed)) throw new AppError('MEDIA_NOT_READY');
    return toMediaView(confirmed);
  }

  async #require(id: string): Promise<Media> {
    const [found] = await this.#dependencies.media.findMany([id]);
    if (!found) throw new AppError('NOT_FOUND');
    return found;
  }

  async #ask<T>(question: () => T | Promise<T>): Promise<T> {
    try {
      return await question();
    } catch (error) {
      this.#dependencies.logger.warn({ err: error }, 'nơi lưu ảnh báo lỗi');
      throw new AppError('UPSTREAM_FAILED');
    }
  }
}

function assertAcceptable({ bytes, format }: StoredImage): void {
  const issues = [
    ...(bytes > MAX_BYTES ? [{ field: 'file', issue: 'TOO_LARGE' }] : []),
    ...(ALLOWED_FORMATS.has(format) ? [] : [{ field: 'file', issue: 'INVALID_FORMAT' }]),
  ];
  if (issues.length > 0) throw new AppError('VALIDATION_FAILED', issues);
}
