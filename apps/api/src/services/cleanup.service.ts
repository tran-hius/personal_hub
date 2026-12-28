import type { CleanupResult } from '@personal-hub/shared';
import { isExpired, requireTrashed } from '../entities/article-lifecycle.ts';
import { UNUSED_MEDIA_MS } from '../entities/media.ts';
import type { ArticleQueries } from '../interfaces/article-queries.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import type { ImageStorage } from '../interfaces/image-storage.ts';
import type { Logger } from '../interfaces/logger.ts';
import type { MediaRepository } from '../interfaces/media-repository.ts';
import type { TransactionRunner } from '../interfaces/transaction-runner.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { Clock } from '../types/clock.ts';
import type { ArticlePurgeService } from './article-purge.service.ts';
import type { MediaLinkService } from './media-link.service.ts';
import type { SiteBuildService } from './site-build.service.ts';

const HOUR_MS = 60 * 60_000;
const PENDING_MEDIA_MS = 24 * HOUR_MS;
/** Mỗi lần dọn không quá chừng này, phần còn lại để lần sau. */
const BATCH_SIZE = 100;

type Dependencies = {
  articles: ArticleRepository;
  queries: ArticleQueries;
  media: MediaRepository;
  storage: ImageStorage;
  purger: ArticlePurgeService;
  mediaLinks: MediaLinkService;
  siteBuild: SiteBuildService;
  transactions: TransactionRunner;
  clock: Clock;
  logger: Logger;
  events: SecurityEvents;
};

/**
 * Xóa hẳn bài quá 48 giờ và ảnh không còn ai dùng. Chạy trùng nhau không gây hại.
 * Một phần bị lỗi thì ghi log rồi làm tiếp phần khác, lần dọn sau thử lại.
 */
export class CleanupService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async run(): Promise<CleanupResult> {
    const purgedArticles = (await this.#attempt(() => this.#purgeAllExpired())) ?? 0;
    await this.#attempt(() => this.#releaseStaleMedia());
    const deletedMedia = (await this.#attempt(() => this.#deleteAllReleased())) ?? 0;
    const { siteBuild } = this.#dependencies;
    const buildRequested = (await this.#attempt(() => siteBuild.catchUp())) ?? false;
    return { purgedArticles, deletedMedia, buildRequested };
  }

  async #purgeAllExpired(): Promise<number> {
    const { queries, clock } = this.#dependencies;
    const expiredIds = await queries.listExpiredIds(clock(), BATCH_SIZE);
    return this.#countDone(expiredIds, (id) => this.#purgeExpired(id));
  }

  async #deleteAllReleased(): Promise<number> {
    const released = await this.#dependencies.media.listDeleting(BATCH_SIZE);
    return this.#countDone(released, (item) => this.#deleteMedia(item));
  }

  async #purgeExpired(id: string): Promise<boolean> {
    const { articles, purger, transactions, clock } = this.#dependencies;
    return transactions.run(async (transaction) => {
      const article = await articles.find(id, transaction);
      if (!article || !isExpired(article, clock())) return false;
      await purger.purge(requireTrashed(article), 'system', transaction);
      return true;
    });
  }

  /** Ảnh cấp chữ ký mà không tải xong, và ảnh đã lâu không gắn vào đâu. */
  async #releaseStaleMedia(): Promise<void> {
    const { media, mediaLinks, transactions, clock } = this.#dependencies;
    // Lập danh sách ngay trong transaction, để ảnh vừa được xác nhận hay gắn vào bài không bị đánh dấu nhầm.
    await transactions.run(async (transaction) => {
      const now = clock().getTime();
      const pendingBefore = new Date(now - PENDING_MEDIA_MS);
      const linkedBefore = new Date(now - UNUSED_MEDIA_MS);
      const staleIds = await media.listStaleIds({ pendingBefore, linkedBefore }, transaction);
      await mediaLinks.release(staleIds, transaction);
    });
  }

  async #deleteMedia({ id, publicId }: { id: string; publicId: string }): Promise<boolean> {
    const { media, storage, mediaLinks } = this.#dependencies;
    // Hỏi lại lần cuối, vì xóa trên nơi lưu ảnh là không lấy lại được.
    if ((await mediaLinks.findUsed([id])).has(id)) return false;
    await storage.delete(publicId);
    await media.delete(id);
    return true;
  }

  /** Lần lượt từng mục, và đếm những mục làm xong. */
  async #countDone<T>(items: T[], work: (item: T) => Promise<boolean>): Promise<number> {
    let done = 0;
    for (const item of items) if (await this.#attempt(() => work(item))) done++;
    return done;
  }

  async #attempt<T>(work: () => Promise<T>): Promise<T | null> {
    try {
      return await work();
    } catch (error) {
      this.#dependencies.events.note('cleanup_failed');
      this.#dependencies.logger.error({ err: error }, 'một phần việc dọn bị lỗi, lần sau thử lại');
      return null;
    }
  }
}
