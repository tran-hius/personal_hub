import type { Collection, Db } from 'mongodb';
import type { ActiveMedia } from '../entities/media.ts';
import type { MediaQueries } from '../interfaces/media-queries.ts';
import type { Page, PageOf } from '../interfaces/paging.ts';
import { toMedia, type MediaDocument } from './mongo-media-repository.ts';

export class MongoMediaQueries implements MediaQueries {
  readonly #collection: Collection<MediaDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('media');
  }

  async listActive({ page, pageSize }: Page): Promise<PageOf<ActiveMedia>> {
    const total = await this.#collection.countDocuments({ state: 'active' });
    const documents = await this.#collection
      .find({ state: 'active' })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray();
    return { items: documents.map(toMedia) as ActiveMedia[], total };
  }
}
