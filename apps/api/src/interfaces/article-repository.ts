import type { Article, ArticleHeader } from '../entities/article.ts';
import type { Transaction } from './transaction-runner.ts';

/** Đọc và ghi từng bài. Trùng slug thì ném `DuplicateKeyError`. */
export interface ArticleRepository {
  insert(article: Article, transaction?: Transaction): Promise<void>;
  /** Mọi bài, kể cả trong thùng rác và đã quá hạn. */
  find(id: string, transaction?: Transaction): Promise<Article | null>;
  /** Thông tin chính của các bài còn trong database, theo thứ tự bất kỳ. */
  findHeaders(ids: string[], transaction?: Transaction): Promise<ArticleHeader[]>;
  /** Chỉ lưu khi trong database vẫn là `previousVersion`, ngược lại thì ném lỗi. */
  save(article: Article, previousVersion: number, transaction: Transaction): Promise<void>;
  /** Chỉ xóa khi trong database vẫn đúng `version` của `article`, ngược lại thì ném lỗi. */
  delete(article: Article, transaction: Transaction): Promise<void>;
  /** Các slug là `base` hoặc `base-<số>` mà bài khác `exceptId` đang giữ. */
  findSlugs(base: string, exceptId: string, transaction: Transaction): Promise<string[]>;
  /** Gỡ chủ đề khỏi mọi bài, không đổi phiên bản hay ngày cập nhật của bài. */
  removeTopic(topicId: string, transaction: Transaction): Promise<void>;
}
