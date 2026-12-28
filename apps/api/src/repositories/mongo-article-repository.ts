import { ObjectId, type Collection, type Db } from 'mongodb';
import type { Article, ArticleHeader } from '../entities/article.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import {
  HEADER_PROJECTION,
  toArticle,
  toArticleDocument,
  toHeader,
  type ArticleDocument,
  type HeaderDocument,
} from './article-document.ts';
import { translateDuplicateKey } from './mongo-duplicate-key.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

export class MongoArticleRepository implements ArticleRepository {
  readonly #collection: Collection<ArticleDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('articles');
  }

  async insert(article: Article, transaction?: Transaction): Promise<void> {
    await translateDuplicateKey(
      this.#collection.insertOne(toArticleDocument(article), optionsOf(transaction)),
    );
  }

  async find(id: string, transaction?: Transaction): Promise<Article | null> {
    const document = await this.#collection.findOne(
      { _id: new ObjectId(id) },
      optionsOf(transaction),
    );
    return document && toArticle(document);
  }

  async findHeaders(ids: string[], transaction?: Transaction): Promise<ArticleHeader[]> {
    const documents = await this.#collection
      .find<HeaderDocument>(
        { _id: { $in: ids.map((id) => new ObjectId(id)) } },
        { projection: HEADER_PROJECTION, ...optionsOf(transaction) },
      )
      .toArray();
    return documents.map(toHeader);
  }

  async save(article: Article, previousVersion: number, transaction: Transaction): Promise<void> {
    const { _id, ...document } = toArticleDocument(article);
    const { matchedCount } = await translateDuplicateKey(
      this.#collection.replaceOne(
        { _id, version: previousVersion },
        document,
        optionsOf(transaction),
      ),
    );
    if (matchedCount !== 1) throw new Error('Bài đã đổi phiên bản trong lúc lưu');
  }

  async delete({ id, version }: Article, transaction: Transaction): Promise<void> {
    const { deletedCount } = await this.#collection.deleteOne(
      { _id: new ObjectId(id), version },
      optionsOf(transaction),
    );
    if (deletedCount !== 1) throw new Error('Bài đã đổi phiên bản trong lúc xóa');
  }

  async findSlugs(base: string, exceptId: string, transaction: Transaction): Promise<string[]> {
    // `base` chỉ gồm chữ thường, số và gạch ngang nên đưa thẳng vào biểu thức được.
    const documents = await this.#collection
      .find(
        { slug: { $regex: `^${base}(-[0-9]+)?$` }, _id: { $ne: new ObjectId(exceptId) } },
        { projection: { slug: 1 }, ...optionsOf(transaction) },
      )
      .toArray();
    return documents.map(({ slug }) => slug);
  }

  async removeTopic(topicId: string, transaction: Transaction): Promise<void> {
    const id = new ObjectId(topicId);
    await this.#collection.updateMany(
      { topicIds: id },
      { $pull: { topicIds: id } },
      optionsOf(transaction),
    );
  }
}
