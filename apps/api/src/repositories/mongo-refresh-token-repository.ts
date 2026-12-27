import type { Collection, Db, Filter } from 'mongodb';
import { RefreshToken } from '../entities/refresh-token.ts';
import type { RefreshTokenRepository } from '../interfaces/refresh-token-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { optionsOf, sessionOf } from './mongo-transaction-runner.ts';

type RefreshTokenDocument = {
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  device?: string | null;
  startedAt?: Date | null;
  usedAt: Date | null;
  revokedAt: Date | null;
  useCount: number;
};

export class MongoRefreshTokenRepository implements RefreshTokenRepository {
  readonly #collection: Collection<RefreshTokenDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('refresh_tokens');
  }

  async insert(token: RefreshToken, transaction: Transaction): Promise<void> {
    await this.#collection.insertOne(
      { ...token, useCount: 0 },
      { session: sessionOf(transaction) },
    );
  }

  async findByHash(tokenHash: string, transaction: Transaction): Promise<RefreshToken | null> {
    const document = await this.#collection.findOne(
      { tokenHash },
      { session: sessionOf(transaction) },
    );
    return document && new RefreshToken(document);
  }

  async markUsed(tokenHash: string, usedAt: Date, transaction: Transaction): Promise<void> {
    // Tăng useCount để document luôn đổi, kể cả khi usedAt giữ nguyên giá trị cũ.
    await this.#collection.updateOne(
      { tokenHash },
      { $set: { usedAt }, $inc: { useCount: 1 } },
      { session: sessionOf(transaction) },
    );
  }

  async listValid(now: Date, transaction?: Transaction): Promise<RefreshToken[]> {
    const documents = await this.#collection
      .find({ revokedAt: null, expiresAt: { $gt: now } }, optionsOf(transaction))
      .toArray();
    return documents.map((document) => new RefreshToken(document));
  }

  revokeFamily(familyId: string, revokedAt: Date, transaction: Transaction): Promise<void> {
    return this.#revoke({ familyId }, revokedAt, transaction);
  }

  revokeAll(revokedAt: Date, transaction: Transaction): Promise<void> {
    return this.#revoke({}, revokedAt, transaction);
  }

  async #revoke(
    filter: Filter<RefreshTokenDocument>,
    revokedAt: Date,
    transaction: Transaction,
  ): Promise<void> {
    await this.#collection.updateMany(
      filter,
      { $set: { revokedAt } },
      { session: sessionOf(transaction) },
    );
  }
}
