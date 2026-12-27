import type { Collection, Db } from 'mongodb';
import type { AuditEntry, SavedAuditEntry } from '../entities/audit-entry.ts';
import type { AuditLogRepository } from '../interfaces/audit-log-repository.ts';
import type { Page, PageOf } from '../interfaces/paging.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

type AuditDocument = Omit<AuditEntry, 'target'> & {
  targetId: string | null;
  targetTitle: string | null;
};

export class MongoAuditLogRepository implements AuditLogRepository {
  readonly #collection: Collection<AuditDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('audit_logs');
  }

  async insert({ target, ...entry }: AuditEntry, transaction?: Transaction): Promise<void> {
    await this.#collection.insertOne(
      { ...entry, targetId: target?.id ?? null, targetTitle: target?.title ?? null },
      optionsOf(transaction),
    );
  }

  async list({ page, pageSize }: Page): Promise<PageOf<SavedAuditEntry>> {
    const total = await this.#collection.estimatedDocumentCount();
    const documents = await this.#collection
      .find()
      .sort({ at: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray();
    const items = documents.map(({ _id, targetId, targetTitle, ...entry }) => ({
      ...entry,
      id: _id.toHexString(),
      target: targetId === null ? null : { id: targetId, title: targetTitle ?? '' },
    }));
    return { items, total };
  }
}
