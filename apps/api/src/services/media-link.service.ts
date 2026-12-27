import { isActive } from '../entities/media.ts';
import type { ArticleQueries } from '../interfaces/article-queries.ts';
import type { MediaRepository } from '../interfaces/media-repository.ts';
import type { RevisionRepository } from '../interfaces/revision-repository.ts';
import type { SettingsRepository } from '../interfaces/settings-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';

type Dependencies = {
  media: MediaRepository;
  articles: ArticleQueries;
  revisions: RevisionRepository;
  settings: SettingsRepository;
  clock: Clock;
};
type LinkInput = { texts: string[]; coverMediaId?: string | null; previousIds: string[] };

/** Địa chỉ của ảnh luôn chứa mã ảnh, dù viết theo cách nào. */
const MEDIA_ID = /(?<![0-9a-f])[0-9a-f]{24}(?![0-9a-f])/g;

/** Biết ảnh nào đang được bài hay trang giới thiệu dùng. */
export class MediaLinkService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  /**
   * Trả về mã các ảnh được nhắc tới trong `texts` và ảnh bìa. Từ chối ảnh chưa tải xong hoặc đang bị xóa.
   *
   * Tìm theo mã ảnh chứ không phân tích địa chỉ. Xóa ảnh là không lấy lại được, nên ảnh nằm trong link,
   * viết khác kiểu, hay lưu lúc chưa cấu hình nơi lưu ảnh cũng phải được tính là đang dùng.
   */
  async link(
    { texts, coverMediaId = null, previousIds }: LinkInput,
    transaction: Transaction,
  ): Promise<string[]> {
    const { media, clock } = this.#dependencies;
    const mentioned = texts.flatMap((text) => text.match(MEDIA_ID) ?? []);
    const wantedIds = [...new Set([coverMediaId, ...mentioned])].filter((id) => id !== null);
    const found = await media.findMany(wantedIds, transaction);
    const isCoverMissing = coverMediaId !== null && !found.some(({ id }) => id === coverMediaId);
    if (isCoverMissing || !found.every(isActive)) throw new AppError('MEDIA_NOT_READY');

    const foundIds = new Set(found.map(({ id }) => id));
    const linkedIds = wantedIds.filter((id) => foundIds.has(id));
    // Cả ảnh vừa bị gỡ, để thời hạn dọn của nó tính từ bây giờ.
    await media.touch([...new Set([...previousIds, ...linkedIds])], clock(), transaction);
    return linkedIds;
  }

  /** Đánh dấu chờ xóa những ảnh không còn bài nào, kể cả bài trong thùng rác, hay trang giới thiệu dùng. */
  async release(mediaIds: string[], transaction: Transaction): Promise<void> {
    if (mediaIds.length === 0) return;
    const { media } = this.#dependencies;
    const used = await this.findUsed(mediaIds, transaction);
    await media.markDeleting(
      mediaIds.filter((id) => !used.has(id)),
      transaction,
    );
  }

  /** Bài, bản cũ của bài và trang giới thiệu đều giữ ảnh lại, để khôi phục bản cũ vẫn còn ảnh. */
  async findUsed(mediaIds: string[], transaction?: Transaction): Promise<Set<string>> {
    const { articles, revisions, settings } = this.#dependencies;
    // Lần lượt từng câu, vì MongoDB không cho chạy song song trong một transaction.
    const inArticles = await articles.findUsedMedia(mediaIds, transaction);
    const inRevisions = await revisions.findUsedMedia(mediaIds, transaction);
    const { aboutMediaIds } = await settings.find(transaction);
    return new Set([...inArticles, ...inRevisions, ...aboutMediaIds]);
  }
}
