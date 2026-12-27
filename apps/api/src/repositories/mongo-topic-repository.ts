import { ObjectId, type Collection, type Db } from 'mongodb';
import type { Topic } from '../entities/topic.ts';
import type { TopicRepository } from '../interfaces/topic-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { translateDuplicateKey } from './mongo-duplicate-key.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

type TopicDocument = Omit<Topic, 'id'> & { _id: ObjectId };

export class MongoTopicRepository implements TopicRepository {
  readonly #collection: Collection<TopicDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('topics');
  }

  async list(transaction?: Transaction): Promise<Topic[]> {
    const documents = await this.#collection
      .find({}, optionsOf(transaction))
      .sort({ position: 1, _id: 1 })
      .toArray();
    return documents.map(({ _id, ...topic }) => ({ id: _id.toHexString(), ...topic }));
  }

  async insert({ id, ...topic }: Topic, transaction: Transaction): Promise<void> {
    await translateDuplicateKey(
      this.#collection.insertOne({ _id: new ObjectId(id), ...topic }, optionsOf(transaction)),
    );
  }

  async save({ id, ...topic }: Topic, transaction: Transaction): Promise<void> {
    await translateDuplicateKey(
      this.#collection.updateOne(
        { _id: new ObjectId(id) },
        { $set: topic },
        optionsOf(transaction),
      ),
    );
  }

  async delete(id: string, transaction: Transaction): Promise<void> {
    await this.#collection.deleteOne({ _id: new ObjectId(id) }, optionsOf(transaction));
  }
}
