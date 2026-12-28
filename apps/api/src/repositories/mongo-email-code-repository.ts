import type { Collection, Db } from 'mongodb';
import type { EmailCode, EmailCodeSlot } from '../entities/admin.ts';
import type { EmailCodeRepository } from '../interfaces/email-code-repository.ts';
import { OWNER_ID } from './mongo-admin-repository.ts';

/** Nằm chung document với tài khoản, nhưng `AdminRepository` không bao giờ đọc ra phần này. */
type CodesDocument = {
  _id: typeof OWNER_ID;
  emailCodes?: Partial<Record<EmailCodeSlot, EmailCode>>;
};

export class MongoEmailCodeRepository implements EmailCodeRepository {
  readonly #collection: Collection<CodesDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('admins');
  }

  async save(slot: EmailCodeSlot, code: EmailCode): Promise<void> {
    await this.#collection.updateOne({ _id: OWNER_ID }, { $set: { [`emailCodes.${slot}`]: code } });
  }

  async use(slot: EmailCodeSlot, hash: string, now: Date): Promise<boolean> {
    const place = `emailCodes.${slot}`;
    const { modifiedCount } = await this.#collection.updateOne(
      { _id: OWNER_ID, [`${place}.hash`]: hash, [`${place}.expiresAt`]: { $gt: now } },
      { $unset: { [place]: '' } },
    );
    return modifiedCount === 1;
  }
}
