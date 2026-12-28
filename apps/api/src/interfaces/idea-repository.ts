import type { Idea } from '../entities/idea.ts';
import type { Transaction } from './transaction-runner.ts';

export interface IdeaRepository {
  /** Mới nhất trước. */
  list(): Promise<Idea[]>;
  count(): Promise<number>;
  find(id: string, transaction?: Transaction): Promise<Idea | null>;
  insert(idea: Idea): Promise<void>;
  /** `false` nếu ý này không còn. */
  delete(id: string, transaction?: Transaction): Promise<boolean>;
}
