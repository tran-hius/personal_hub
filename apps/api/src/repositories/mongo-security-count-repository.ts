import type { SecurityCounts } from '@personal-hub/shared';
import type { Collection, Db } from 'mongodb';
import type { SecurityCountRepository } from '../interfaces/security-count-repository.ts';

const HOUR_MS = 60 * 60_000;
const NONE: SecurityCounts = { failedLogins: 0, blockedCalls: 0, serverErrors: 0 };

export class MongoSecurityCountRepository implements SecurityCountRepository {
  readonly #collection: Collection<SecurityCounts & { hour: Date }>;

  constructor(db: Db) {
    this.#collection = db.collection('security_counts');
  }

  async add(at: Date, counts: SecurityCounts): Promise<void> {
    const hour = new Date(at.getTime() - (at.getTime() % HOUR_MS));
    await this.#collection.updateOne({ hour }, { $inc: counts }, { upsert: true });
  }

  async sumSince(since: Date): Promise<SecurityCounts> {
    const [total] = await this.#collection
      .aggregate<SecurityCounts>([
        { $match: { hour: { $gt: new Date(since.getTime() - HOUR_MS) } } },
        {
          $group: {
            _id: null,
            failedLogins: { $sum: '$failedLogins' },
            blockedCalls: { $sum: '$blockedCalls' },
            serverErrors: { $sum: '$serverErrors' },
          },
        },
        { $project: { _id: 0 } },
      ])
      .toArray();
    return total ?? NONE;
  }
}
