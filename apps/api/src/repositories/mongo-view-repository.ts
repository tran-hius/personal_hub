import { ObjectId, type Collection, type Db, type Document } from 'mongodb';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import type { DayRange, ViewCount, ViewRepository } from '../interfaces/view-repository.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

type ArticleViewDocument = { articleId: ObjectId; day: Date; views: number };
type ReferrerViewDocument = { host: string; day: Date; views: number };

/** Cộng lượt xem theo một trường, trong một khoảng ngày. */
const sumBy = (field: string, { from, until }: DayRange): Document[] => [
  { $match: { day: { $gte: from, $lt: until } } },
  { $group: { _id: `$${field}`, views: { $sum: '$views' } } },
];
const mostViewed = (limit: number): Document[] => [
  { $sort: { views: -1, _id: 1 } },
  { $limit: limit },
];

export class MongoViewRepository implements ViewRepository {
  readonly #articles: Collection<ArticleViewDocument>;
  readonly #referrers: Collection<ReferrerViewDocument>;

  constructor(db: Db) {
    this.#articles = db.collection('article_views');
    this.#referrers = db.collection('referrer_views');
  }

  async record({
    articleId,
    day,
    referrer,
  }: {
    articleId: string;
    day: Date;
    referrer: string | null;
  }): Promise<void> {
    const oneMore = { $inc: { views: 1 } };
    const upsert = { upsert: true };
    await this.#articles.updateOne({ articleId: new ObjectId(articleId), day }, oneMore, upsert);
    if (referrer !== null)
      await this.#referrers.updateOne({ host: referrer, day }, oneMore, upsert);
  }

  countReferrers(day: Date): Promise<number> {
    return this.#referrers.countDocuments({ day });
  }

  async hasReferrer(day: Date, host: string): Promise<boolean> {
    return (await this.#referrers.findOne({ host, day }, { projection: { _id: 1 } })) !== null;
  }

  async countByDay(range: DayRange): Promise<ViewCount<Date>[]> {
    const rows = await this.#articles
      .aggregate<{ _id: Date; views: number }>([...sumBy('day', range), { $sort: { _id: 1 } }])
      .toArray();
    return rows.map(({ _id, views }) => ({ key: _id, views }));
  }

  async topArticles(range: DayRange, limit: number): Promise<ViewCount<string>[]> {
    const rows = await this.#articles
      .aggregate<{
        _id: ObjectId;
        views: number;
      }>([...sumBy('articleId', range), ...mostViewed(limit)])
      .toArray();
    return rows.map(({ _id, views }) => ({ key: _id.toHexString(), views }));
  }

  async topReferrers(range: DayRange, limit: number): Promise<ViewCount<string>[]> {
    const rows = await this.#referrers
      .aggregate<{ _id: string; views: number }>([...sumBy('host', range), ...mostViewed(limit)])
      .toArray();
    return rows.map(({ _id, views }) => ({ key: _id, views }));
  }

  async deleteArticle(articleId: string, transaction: Transaction): Promise<void> {
    await this.#articles.deleteMany({ articleId: new ObjectId(articleId) }, optionsOf(transaction));
  }
}
