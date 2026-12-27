import type { Series } from '../entities/series.ts';
import type { Transaction } from './transaction-runner.ts';

/** Trùng tên (không phân biệt hoa thường) hoặc slug thì ném `DuplicateKeyError`. */
export interface SeriesRepository {
  /** Mới tạo trước. */
  list(transaction?: Transaction): Promise<Series[]>;
  insert(series: Series, transaction: Transaction): Promise<void>;
  save(series: Series, transaction: Transaction): Promise<void>;
  delete(id: string, transaction: Transaction): Promise<void>;
  /** Gỡ bài khỏi chuỗi đang chứa nó, và tăng phiên bản của chuỗi đó. */
  removeArticle(articleId: string, transaction: Transaction): Promise<void>;
}
