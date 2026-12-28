import { ObjectId, type Collection, type Db } from 'mongodb';
import type { GlossaryTerm } from '../entities/glossary-term.ts';
import type { GlossaryRepository } from '../interfaces/glossary-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

type TermDocument = Omit<GlossaryTerm, 'id'> & { _id: ObjectId };

export class MongoGlossaryRepository implements GlossaryRepository {
  readonly #collection: Collection<TermDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('glossary');
  }

  async list(transaction?: Transaction): Promise<GlossaryTerm[]> {
    const documents = await this.#collection
      .find({}, optionsOf(transaction))
      .sort({ _id: 1 })
      .toArray();
    return documents.map(({ _id, ...term }) => ({ id: _id.toHexString(), ...term }));
  }

  async insert({ id, ...term }: GlossaryTerm, transaction: Transaction): Promise<void> {
    await this.#collection.insertOne({ _id: new ObjectId(id), ...term }, optionsOf(transaction));
  }

  async save({ id, ...term }: GlossaryTerm, transaction: Transaction): Promise<void> {
    await this.#collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: term },
      optionsOf(transaction),
    );
  }

  async delete(id: string, transaction: Transaction): Promise<void> {
    await this.#collection.deleteOne({ _id: new ObjectId(id) }, optionsOf(transaction));
  }
}
