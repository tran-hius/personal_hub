import { ObjectId, type Collection, type Db } from 'mongodb';
import type {
  ArticleRevision,
  RevisionDate,
  RevisionHeader,
} from '../entities/article-revision.ts';
import type { RevisionRepository } from '../interfaces/revision-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

type RevisionDocument = Omit<ArticleRevision, 'id' | 'articleId' | 'mediaIds'> & {
  _id: ObjectId;
  articleId: ObjectId;
  mediaIds: ObjectId[];
};

const NEWEST_FIRST = { createdAt: -1, _id: -1 } as const;
const hex = (id: ObjectId) => id.toHexString();

export class MongoRevisionRepository implements RevisionRepository {
  readonly #collection: Collection<RevisionDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('article_revisions');
  }

  async insert(revision: ArticleRevision, transaction: Transaction): Promise<void> {
    const { id, articleId, mediaIds, ...fields } = revision;
    await this.#collection.insertOne(
      {
        _id: new ObjectId(id),
        articleId: new ObjectId(articleId),
        mediaIds: mediaIds.map((mediaId) => new ObjectId(mediaId)),
        ...fields,
      },
      optionsOf(transaction),
    );
  }

  async list(articleId: string): Promise<RevisionHeader[]> {
    const documents = await this.#collection
      .find({ articleId: new ObjectId(articleId) }, { projection: { title: 1, savedAt: 1 } })
      .sort(NEWEST_FIRST)
      .toArray();
    return documents.map(({ _id, title, savedAt }) => ({ id: hex(_id), title, savedAt }));
  }

  async find(articleId: string, id: string): Promise<ArticleRevision | null> {
    const document = await this.#collection.findOne({
      _id: new ObjectId(id),
      articleId: new ObjectId(articleId),
    });
    if (!document) return null;
    const { _id, mediaIds, ...fields } = document;
    return { ...fields, id: hex(_id), articleId, mediaIds: mediaIds.map(hex) };
  }

  async listDates(articleId: string, transaction: Transaction): Promise<RevisionDate[]> {
    const documents = await this.#collection
      .find(
        { articleId: new ObjectId(articleId) },
        { projection: { createdAt: 1 }, ...optionsOf(transaction) },
      )
      .sort(NEWEST_FIRST)
      .toArray();
    return documents.map(({ _id, createdAt }) => ({ id: hex(_id), createdAt }));
  }

  async deleteMany(ids: string[], transaction: Transaction): Promise<void> {
    const filter = { _id: { $in: ids.map((id) => new ObjectId(id)) } };
    await this.#collection.deleteMany(filter, optionsOf(transaction));
  }

  async deleteAll(articleId: string, transaction: Transaction): Promise<string[]> {
    const filter = { articleId: new ObjectId(articleId) };
    const documents = await this.#collection
      .find(filter, { projection: { mediaIds: 1 }, ...optionsOf(transaction) })
      .toArray();
    await this.#collection.deleteMany(filter, optionsOf(transaction));
    return [...new Set(documents.flatMap(({ mediaIds }) => mediaIds.map(hex)))];
  }

  async findUsedMedia(mediaIds: string[], transaction?: Transaction): Promise<Set<string>> {
    const candidates = new Set(mediaIds);
    const documents = await this.#collection
      .find(
        { mediaIds: { $in: mediaIds.map((id) => new ObjectId(id)) } },
        { projection: { mediaIds: 1 }, ...optionsOf(transaction) },
      )
      .toArray();
    const used = documents.flatMap((document) => document.mediaIds.map(hex));
    return new Set(used.filter((id) => candidates.has(id)));
  }
}
