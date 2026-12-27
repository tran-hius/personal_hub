import type { ArticleStatus, ArticleType, SortMode } from '@personal-hub/shared';
import type { Article, ArticleHeader, Trashed } from '../entities/article.ts';
import type { Page, PageOf } from './paging.ts';
import type { Transaction } from './transaction-runner.ts';

export type ActiveFilter = { status?: ArticleStatus; type?: ArticleType; topicId?: string };

export type MediaUser = Pick<Article, 'id' | 'title' | 'mediaIds' | 'deletedAt'>;

/** Các câu hỏi về nhiều bài. "Công khai" là đã đăng và không nằm trong thùng rác. */
export interface ArticleQueries {
  /** Bài ngoài thùng rác, mới sửa trước. */
  listActive(filter: ActiveFilter, page: Page): Promise<PageOf<ArticleHeader>>;
  /** Bài còn khôi phục được tại `now`, sắp hết hạn trước. */
  listTrash(now: Date, page: Page): Promise<PageOf<Trashed<ArticleHeader>>>;
  /** Toàn bộ bài công khai: bài ghim gần nhất trước, rồi theo `sort`. */
  listPublic(sort: SortMode, transaction: Transaction): Promise<Article[]>;
  /** Mã của các bài đã hết 48 giờ trong thùng rác. */
  listExpiredIds(now: Date, limit: number): Promise<string[]>;
  /**
   * Số bài của từng chủ đề: cả nháp và thùng rác, trừ bài đã quá hạn tại `now`.
   * Chủ đề không có bài nào thì không có trong kết quả.
   */
  countByTopic(now: Date): Promise<Map<string, number>>;
  /** Trong `mediaIds`, những ảnh còn được một bài bất kỳ dùng, kể cả bài trong thùng rác. */
  findUsedMedia(mediaIds: string[], transaction?: Transaction): Promise<Set<string>>;
  /** Các bài đang dùng ít nhất một trong `mediaIds`, kể cả bài trong thùng rác. */
  listMediaUsers(mediaIds: string[]): Promise<MediaUser[]>;
  /** Mã của bài công khai có `slug`. */
  findPublicId(slug: string): Promise<string | null>;
}
