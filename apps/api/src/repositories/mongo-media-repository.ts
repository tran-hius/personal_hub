import { ObjectId, type Collection, type Db } from 'mongodb';
import type { Media } from '../entities/media.ts';
import type { MediaFile, MediaRepository, StaleLimits } from '../interfaces/media-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

export type MediaDocument = Omit<Media, 'id'> & { _id: ObjectId };

export const toMedia = ({ _id, ...media }: MediaDocument): Media => ({
  id: _id.toHexString(),
  ...media,
});
const anyOf = (ids: string[]) => ({ _id: { $in: ids.map((id) => new ObjectId(id)) } });

export class MongoMediaRepository implements MediaRepository {
  readonly #collection: Collection<MediaDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('media');
  }

  async insert({ id, ...media }: Media): Promise<void> {
    await this.#collection.insertOne({ _id: new ObjectId(id), ...media });
  }

  async findMany(ids: string[], transaction?: Transaction): Promise<Media[]> {
    if (ids.length === 0) return [];
    const documents = await this.#collection.find(anyOf(ids), optionsOf(transaction)).toArray();
    return documents.map(toMedia);
  }

  async activate(id: string, file: MediaFile, now: Date): Promise<void> {
    await this.#collection.updateOne(
      { _id: new ObjectId(id), state: 'pending' },
      { $set: { ...file, state: 'active', lastLinkedAt: now } },
    );
  }

  async touch(ids: string[], now: Date, transaction: Transaction): Promise<void> {
    await this.#collection.updateMany(
      anyOf(ids),
      { $set: { lastLinkedAt: now } },
      optionsOf(transaction),
    );
  }

  async markDeleting(ids: string[], transaction: Transaction): Promise<void> {
    await this.#collection.updateMany(
      anyOf(ids),
      { $set: { state: 'deleting' } },
      optionsOf(transaction),
    );
  }

  async listStaleIds(
    { pendingBefore, linkedBefore }: StaleLimits,
    transaction: Transaction,
  ): Promise<string[]> {
    const documents = await this.#collection
      .find(
        {
          $or: [
            { state: 'pending', createdAt: { $lt: pendingBefore } },
            { state: 'active', lastLinkedAt: { $lt: linkedBefore } },
          ],
        },
        { projection: { _id: 1 }, ...optionsOf(transaction) },
      )
      .toArray();
    return documents.map(({ _id }) => _id.toHexString());
  }

  async listDeleting(limit: number): Promise<Media[]> {
    const documents = await this.#collection.find({ state: 'deleting' }).limit(limit).toArray();
    return documents.map(toMedia);
  }

  async delete(id: string): Promise<void> {
    await this.#collection.deleteOne({ _id: new ObjectId(id) });
  }
}
