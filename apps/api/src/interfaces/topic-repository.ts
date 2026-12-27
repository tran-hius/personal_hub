import type { Topic } from '../entities/topic.ts';
import type { Transaction } from './transaction-runner.ts';

/** Trùng tên (không phân biệt hoa thường) hoặc slug thì ném `DuplicateKeyError`. */
export interface TopicRepository {
  /** Theo thứ tự chủ trang đã sắp. */
  list(transaction?: Transaction): Promise<Topic[]>;
  insert(topic: Topic, transaction: Transaction): Promise<void>;
  save(topic: Topic, transaction: Transaction): Promise<void>;
  delete(id: string, transaction: Transaction): Promise<void>;
}
