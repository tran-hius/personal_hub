import type { GlossaryTerm } from '../entities/glossary-term.ts';
import type { Transaction } from './transaction-runner.ts';

export interface GlossaryRepository {
  /** Theo thứ tự tạo. */
  list(transaction?: Transaction): Promise<GlossaryTerm[]>;
  insert(term: GlossaryTerm, transaction: Transaction): Promise<void>;
  save(term: GlossaryTerm, transaction: Transaction): Promise<void>;
  delete(id: string, transaction: Transaction): Promise<void>;
}
