import { ObjectId, type Collection, type Db, type WithId } from 'mongodb';
import type { SavedSecurityAlert, SecurityAlert } from '../entities/security-alert.ts';
import type { Page, PageOf } from '../interfaces/paging.ts';
import type {
  AlertReport,
  SecurityAlertRepository,
} from '../interfaces/security-alert-repository.ts';

const fromDocument = ({ _id, ...alert }: WithId<SecurityAlert>): SavedSecurityAlert => ({
  id: _id.toHexString(),
  ...alert,
});
const NEWEST_FIRST = { firstAt: -1, _id: -1 } as const;

export class MongoSecurityAlertRepository implements SecurityAlertRepository {
  readonly #collection: Collection<SecurityAlert>;

  constructor(db: Db) {
    this.#collection = db.collection('security_alerts');
  }

  async add({ at, ...report }: AlertReport): Promise<SavedSecurityAlert> {
    const alert = { ...report, firstAt: at, lastAt: at, readAt: null };
    const { insertedId } = await this.#collection.insertOne({ ...alert });
    return { id: insertedId.toHexString(), ...alert };
  }

  async addOrMerge(report: AlertReport, since: Date): Promise<SavedSecurityAlert | null> {
    const { kind, count, at } = report;
    const merged = await this.#collection.updateOne(
      { kind, firstAt: { $gt: since }, readAt: null },
      { $inc: { count }, $max: { lastAt: at } },
    );
    return merged.matchedCount > 0 ? null : this.add(report);
  }

  async list({ page, pageSize }: Page): Promise<PageOf<SavedSecurityAlert>> {
    const total = await this.#collection.countDocuments();
    const documents = await this.#collection
      .find()
      .sort(NEWEST_FIRST)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray();
    return { items: documents.map(fromDocument), total };
  }

  countUnread(): Promise<number> {
    return this.#collection.countDocuments({ readAt: null });
  }

  async latestUnreadCritical(): Promise<SavedSecurityAlert | null> {
    const unread = { severity: 'critical', readAt: null } as const;
    const found = await this.#collection.findOne(unread, { sort: NEWEST_FIRST });
    return found && fromDocument(found);
  }

  async markRead(ids: string[], readAt: Date): Promise<void> {
    await this.#collection.updateMany(
      { _id: { $in: ids.map((id) => new ObjectId(id)) }, readAt: null },
      { $set: { readAt } },
    );
  }
}
