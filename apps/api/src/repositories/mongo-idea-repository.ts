import { ObjectId, type Collection, type Db, type WithId } from 'mongodb';
import type { Idea } from '../entities/idea.ts';
import type { IdeaRepository } from '../interfaces/idea-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

type IdeaDocument = Omit<Idea, 'id'> & { _id: ObjectId };

const toIdea = ({ _id, ...idea }: WithId<IdeaDocument>): Idea => ({
  id: _id.toHexString(),
  ...idea,
});

export class MongoIdeaRepository implements IdeaRepository {
  readonly #collection: Collection<IdeaDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('ideas');
  }

  async list(): Promise<Idea[]> {
    // Mã bắt đầu bằng thời điểm tạo, nên không cần index riêng cho ngày.
    return (await this.#collection.find().sort({ _id: -1 }).toArray()).map(toIdea);
  }

  count(): Promise<number> {
    return this.#collection.countDocuments();
  }

  async find(id: string, transaction?: Transaction): Promise<Idea | null> {
    const document = await this.#collection.findOne(
      { _id: new ObjectId(id) },
      optionsOf(transaction),
    );
    return document && toIdea(document);
  }

  async insert({ id, ...idea }: Idea): Promise<void> {
    await this.#collection.insertOne({ _id: new ObjectId(id), ...idea });
  }

  async delete(id: string, transaction?: Transaction): Promise<boolean> {
    const { deletedCount } = await this.#collection.deleteOne(
      { _id: new ObjectId(id) },
      optionsOf(transaction),
    );
    return deletedCount === 1;
  }
}
