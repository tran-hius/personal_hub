import type {
  ArticleRevision,
  RevisionDate,
  RevisionHeader,
} from '../entities/article-revision.ts';
import type { Transaction } from './transaction-runner.ts';

export interface RevisionRepository {
  insert(revision: ArticleRevision, transaction: Transaction): Promise<void>;
  /** Mới cất trước. */
  list(articleId: string): Promise<RevisionHeader[]>;
  find(articleId: string, id: string): Promise<ArticleRevision | null>;
  /** Mới cất trước. */
  listDates(articleId: string, transaction: Transaction): Promise<RevisionDate[]>;
  deleteMany(ids: string[], transaction: Transaction): Promise<void>;
  /** Xóa cả lịch sử của bài. Trả về mã mọi ảnh từng nằm trong đó. */
  deleteAll(articleId: string, transaction: Transaction): Promise<string[]>;
  /** Trong `mediaIds`, những ảnh còn nằm trong một bản cũ bất kỳ. */
  findUsedMedia(mediaIds: string[], transaction?: Transaction): Promise<Set<string>>;
}
