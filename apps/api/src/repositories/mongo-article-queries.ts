import type { SortMode } from '@personal-hub/shared';
import { ObjectId, type Collection, type Db, type Filter, type Sort } from 'mongodb';
import type { Article, ArticleHeader, Trashed } from '../entities/article.ts';
import type { ActiveFilter, ArticleQueries, MediaUser } from '../interfaces/article-queries.ts';
import type { Page, PageOf } from '../interfaces/paging.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import {
  HEADER_PROJECTION,
  toArticle,
  toHeader,
  type ArticleDocument,
  type HeaderDocument,
} from './article-document.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

type ArticleFilter = Filter<ArticleDocument>;

const ACTIVE: ArticleFilter = { deletedAt: { $exists: false } };

const SORTS: Record<SortMode, Record<string, 1 | -1>> = {
  newest: { publishedAt: -1 },
  oldest: { publishedAt: 1 },
  recently_updated: { contentUpdatedAt: -1 },
};
/** `null` đứng sau cùng khi sắp giảm dần, nên bài ghim luôn ở trước. */
const publicSort = (sort: SortMode): Sort => ({ pinnedAt: -1, ...SORTS[sort], _id: -1 });

const matching = ({ topicId, ...fields }: ActiveFilter): ArticleFilter => ({
  ...fields,
  ...(topicId !== undefined && { topicIds: new ObjectId(topicId) }),
});

type HeaderSearch = { sort: Sort; page: Page };

async function findHeaders(
  collection: Collection<ArticleDocument>,
  query: ArticleFilter,
  { sort, page: { page, pageSize } }: HeaderSearch,
) {
  const total = await collection.countDocuments(query);
  const items = await collection
    .find<HeaderDocument>(query, { projection: HEADER_PROJECTION })
    .sort(sort)
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .toArray();
  return { items, total };
}

export class MongoArticleQueries implements ArticleQueries {
  readonly #collection: Collection<ArticleDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('articles');
  }

  async listActive(filter: ActiveFilter, page: Page): Promise<PageOf<ArticleHeader>> {
    const query = { ...matching(filter), ...ACTIVE };
    const { items, total } = await findHeaders(this.#collection, query, {
      sort: { updatedAt: -1, _id: -1 },
      page,
    });
    return { items: items.map(toHeader), total };
  }

  async listTrash(now: Date, page: Page): Promise<PageOf<Trashed<ArticleHeader>>> {
    const query = { purgeAt: { $gt: now } };
    const { items, total } = await findHeaders(this.#collection, query, {
      sort: { purgeAt: 1, _id: 1 },
      page,
    });
    return { items: items.map((item) => toHeader(item) as Trashed<ArticleHeader>), total };
  }

  async listPublic(sort: SortMode, transaction: Transaction): Promise<Article[]> {
    const documents = await this.#collection
      .find({ ...ACTIVE, status: 'published' }, optionsOf(transaction))
      .sort(publicSort(sort))
      .toArray();
    return documents.map(toArticle);
  }

  async listExpiredIds(now: Date, limit: number): Promise<string[]> {
    const documents = await this.#collection
      .find({ purgeAt: { $lte: now } }, { projection: { _id: 1 } })
      .sort({ purgeAt: 1 })
      .limit(limit)
      .toArray();
    return documents.map(({ _id }) => _id.toHexString());
  }

  async countByTopic(now: Date): Promise<Map<string, number>> {
    const query = { $or: [ACTIVE, { purgeAt: { $gt: now } }] };
    const stages = [
      { $match: query },
      { $unwind: '$topicIds' },
      { $group: { _id: '$topicIds', count: { $sum: 1 } } },
    ];
    const rows = await this.#collection
      .aggregate<{ _id: ObjectId; count: number }>(stages)
      .toArray();
    return new Map(rows.map(({ _id, count }) => [_id.toHexString(), count]));
  }

  async findUsedMedia(mediaIds: string[], transaction?: Transaction): Promise<Set<string>> {
    const candidates = new Set(mediaIds);
    const documents = await this.#collection
      .find(
        { mediaIds: { $in: mediaIds.map((id) => new ObjectId(id)) } },
        { projection: { mediaIds: 1 }, ...optionsOf(transaction) },
      )
      .toArray();
    const used = documents.flatMap((document) => document.mediaIds.map((id) => id.toHexString()));
    return new Set(used.filter((id) => candidates.has(id)));
  }

  async listMediaUsers(mediaIds: string[]): Promise<MediaUser[]> {
    const documents = await this.#collection
      .find(
        { mediaIds: { $in: mediaIds.map((id) => new ObjectId(id)) } },
        { projection: { title: 1, mediaIds: 1, deletedAt: 1 } },
      )
      .sort({ _id: 1 })
      .toArray();
    return documents.map((document) => ({
      id: document._id.toHexString(),
      title: document.title,
      mediaIds: document.mediaIds.map((id) => id.toHexString()),
      deletedAt: document.deletedAt ?? null,
    }));
  }

  async findPublicId(slug: string): Promise<string | null> {
    const found = await this.#collection.findOne(
      { ...ACTIVE, status: 'published', slug },
      { projection: { _id: 1 } },
    );
    return found?._id.toHexString() ?? null;
  }
}
