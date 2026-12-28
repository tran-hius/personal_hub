import type { Collection, Db } from 'mongodb';
import type { KnownDevice } from '../entities/known-device.ts';
import type { KnownDeviceRepository } from '../interfaces/known-device-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { sessionOf } from './mongo-transaction-runner.ts';

export class MongoKnownDeviceRepository implements KnownDeviceRepository {
  readonly #collection: Collection<KnownDevice>;

  constructor(db: Db) {
    this.#collection = db.collection('known_devices');
  }

  async isKnown(tokenHash: string, now: Date): Promise<boolean> {
    const found = await this.#collection.findOne({ tokenHash, expiresAt: { $gt: now } });
    return found !== null;
  }

  async save({ tokenHash, lastUsedAt, expiresAt }: KnownDevice, keep: number): Promise<void> {
    await this.#collection.updateOne(
      { tokenHash },
      { $set: { lastUsedAt, expiresAt } },
      { upsert: true },
    );
    const extra = await this.#collection
      .find()
      .sort({ lastUsedAt: -1, _id: -1 })
      .skip(keep)
      .toArray();
    if (extra.length > 0)
      await this.#collection.deleteMany({ _id: { $in: extra.map(({ _id }) => _id) } });
  }

  async clear(transaction: Transaction): Promise<void> {
    await this.#collection.deleteMany({}, { session: sessionOf(transaction) });
  }
}
