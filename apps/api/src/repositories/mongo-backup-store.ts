import type { Collection, Db, MongoClient } from 'mongodb';
import {
  AUDIT_COLLECTION,
  BACKUP_COLLECTIONS,
  CONTENT_COLLECTIONS,
  prepareRestore,
  type BackupCollection,
  type BackupData,
  type CurrentState,
  type RawDocument,
} from '../entities/backup.ts';
import { INDEXES } from './indexes.ts';

const stagingName = (name: string) => `khoi_phuc_${name}`;

/** Đọc và thay toàn bộ nội dung của database, dùng cho sao lưu và khôi phục. */
export class MongoBackupStore {
  readonly #client: MongoClient;
  readonly #db: Db;

  constructor(client: MongoClient, db: Db) {
    this.#client = client;
    this.#db = db;
  }

  /** Mọi collection tại đúng một thời điểm, kể cả khi website đang được dùng. */
  async read(): Promise<BackupData> {
    const session = this.#client.startSession({ snapshot: true });
    try {
      const entries: [BackupCollection, RawDocument[]][] = [];
      for (const name of BACKUP_COLLECTIONS)
        entries.push([name, await this.#collection(name).find({}, { session }).toArray()]);
      return Object.fromEntries(entries) as BackupData;
    } finally {
      await session.endSession();
    }
  }

  /**
   * Ghi hết vào các collection tạm rồi mới đổi tên vào chỗ thật. Đứt mạng lúc đang ghi thì dữ liệu cũ còn nguyên.
   * Nhật ký chỉ được thêm vào, không bị thay, để không mất dấu những gì đã làm sau lần sao lưu.
   */
  async replace(backup: BackupData): Promise<void> {
    const data = prepareRestore(backup, await this.#currentState());
    for (const name of CONTENT_COLLECTIONS) await this.#fillStaging(name, data[name]);
    // Bài về trước ảnh, để không lúc nào ảnh trông như không còn bài nào dùng.
    for (const name of CONTENT_COLLECTIONS)
      await this.#collection(stagingName(name)).rename(name, { dropTarget: true });
    await this.#addMissing(data[AUDIT_COLLECTION]);
  }

  async #fillStaging(name: BackupCollection, documents: RawDocument[]): Promise<void> {
    const staging = stagingName(name);
    await this.#db.dropCollection(staging).catch(() => false); // Có thể còn lại từ lần bị đứt trước.
    await this.#db.createCollection(staging);
    const indexes = INDEXES[name];
    if (indexes) await this.#db.collection(staging).createIndexes(indexes);
    if (documents.length > 0) await this.#collection(staging).insertMany(documents);
  }

  async #addMissing(documents: RawDocument[]): Promise<void> {
    const audits = this.#collection(AUDIT_COLLECTION);
    const saved = await audits.find({}, { projection: { _id: 1 } }).toArray();
    const known = new Set(saved.map(({ _id }) => String(_id)));
    const missing = documents.filter(({ _id }) => !known.has(String(_id)));
    if (missing.length > 0) await audits.insertMany(missing);
  }

  async #currentState(): Promise<CurrentState> {
    const purges = await this.#collection(AUDIT_COLLECTION)
      .find({ action: 'article_purge', result: 'success' })
      .toArray();
    const hidden = await this.#collection('articles')
      .find({ $or: [{ status: { $ne: 'published' } }, { deletedAt: { $exists: true } }] })
      .project<Pick<RawDocument, '_id'>>({ _id: 1 })
      .toArray();
    const settings = await this.#collection('settings').findOne({});
    const contentVersion = settings?.contentVersion;
    return {
      hiddenArticleIds: new Set([
        ...purges.map(({ targetId }) => String(targetId)),
        ...hidden.map(({ _id }) => String(_id)),
      ]),
      contentVersion: typeof contentVersion === 'number' ? contentVersion : 0,
    };
  }

  #collection(name: string): Collection<RawDocument> {
    return this.#db.collection<RawDocument>(name);
  }
}
