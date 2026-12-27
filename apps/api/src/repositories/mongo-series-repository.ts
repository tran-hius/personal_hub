import { ObjectId, type Collection, type Db } from 'mongodb';
import type { Series } from '../entities/series.ts';
import type { SeriesRepository } from '../interfaces/series-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { translateDuplicateKey } from './mongo-duplicate-key.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

type SeriesDocument = Omit<Series, 'id' | 'articleIds'> & { _id: ObjectId; articleIds: ObjectId[] };

const toDocument = ({ id, articleIds, ...fields }: Series): SeriesDocument => ({
  _id: new ObjectId(id),
  ...fields,
  articleIds: articleIds.map((articleId) => new ObjectId(articleId)),
});

export class MongoSeriesRepository implements SeriesRepository {
  readonly #collection: Collection<SeriesDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('series');
  }

  async list(transaction?: Transaction): Promise<Series[]> {
    const documents = await this.#collection
      .find({}, optionsOf(transaction))
      .sort({ createdAt: -1, _id: -1 })
      .toArray();
    return documents.map(({ _id, articleIds, ...fields }) => ({
      id: _id.toHexString(),
      ...fields,
      articleIds: articleIds.map((articleId) => articleId.toHexString()),
    }));
  }

  async insert(series: Series, transaction: Transaction): Promise<void> {
    await translateDuplicateKey(
      this.#collection.insertOne(toDocument(series), optionsOf(transaction)),
    );
  }

  async save(series: Series, transaction: Transaction): Promise<void> {
    const { _id, ...fields } = toDocument(series);
    await translateDuplicateKey(
      this.#collection.updateOne({ _id }, { $set: fields }, optionsOf(transaction)),
    );
  }

  async delete(id: string, transaction: Transaction): Promise<void> {
    await this.#collection.deleteOne({ _id: new ObjectId(id) }, optionsOf(transaction));
  }

  async removeArticle(articleId: string, transaction: Transaction): Promise<void> {
    const id = new ObjectId(articleId);
    await this.#collection.updateMany(
      { articleIds: id },
      { $pull: { articleIds: id }, $inc: { version: 1 } },
      optionsOf(transaction),
    );
  }
}
