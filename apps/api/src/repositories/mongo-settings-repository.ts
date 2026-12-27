import { ObjectId, type Collection, type Db } from 'mongodb';
import {
  ADDED_FIELDS,
  DEFAULT_WELCOME,
  defaultSettings,
  RETIRED_WELCOME,
  type SiteSettings,
} from '../entities/site-settings.ts';
import type {
  BuildRequest,
  SettingsEdit,
  SettingsRepository,
} from '../interfaces/settings-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { optionsOf } from './mongo-transaction-runner.ts';

/** `_id` cố định, nên chính database bảo đảm chỉ có một bản thiết lập. */
const SITE_ID = 'site';
type SettingsDocument = Omit<SiteSettings, 'aboutMediaIds'> & {
  _id: typeof SITE_ID;
  aboutMediaIds: ObjectId[];
};

export class MongoSettingsRepository implements SettingsRepository {
  readonly #collection: Collection<SettingsDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('settings');
  }

  async initialize(now: Date): Promise<void> {
    await this.#collection.updateOne(
      { _id: SITE_ID },
      { $setOnInsert: { ...defaultSettings(now), aboutMediaIds: [] } },
      { upsert: true },
    );
    for (const [field, value] of Object.entries(ADDED_FIELDS))
      await this.#collection.updateOne(
        { _id: SITE_ID, [field]: { $exists: false } },
        { $set: { [field]: value } },
      );
    for (const field of ['slogan', 'intro'] as const)
      await this.#collection.updateOne(
        { _id: SITE_ID, [field]: RETIRED_WELCOME[field] },
        { $set: { [field]: DEFAULT_WELCOME[field] } },
      );
  }

  async find(transaction?: Transaction): Promise<SiteSettings> {
    const document = await this.#collection.findOne<Omit<SettingsDocument, '_id'>>(
      { _id: SITE_ID },
      { projection: { _id: 0 }, ...optionsOf(transaction) },
    );
    if (!document) throw new Error('Chưa khởi tạo thiết lập');
    const { aboutMediaIds, ...settings } = document;
    return { ...settings, aboutMediaIds: aboutMediaIds.map((id) => id.toHexString()) };
  }

  async update(
    { aboutMediaIds, ...edit }: SettingsEdit,
    now: Date,
    transaction: Transaction,
  ): Promise<void> {
    const mediaIds = aboutMediaIds && {
      aboutMediaIds: aboutMediaIds.map((id) => new ObjectId(id)),
    };
    await this.#collection.updateOne(
      { _id: SITE_ID },
      { $set: { ...edit, ...mediaIds, updatedAt: now }, $inc: { version: 1 } },
      optionsOf(transaction),
    );
  }

  async bumpContentVersion(transaction: Transaction): Promise<void> {
    await this.#collection.updateOne(
      { _id: SITE_ID },
      { $inc: { contentVersion: 1 }, $set: { buildRequestedAt: null, buildError: null } },
      optionsOf(transaction),
    );
  }

  async recordBuildRequest(request: BuildRequest): Promise<void> {
    await this.#collection.updateOne({ _id: SITE_ID }, { $set: request });
  }
}
