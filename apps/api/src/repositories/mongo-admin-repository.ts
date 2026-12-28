import type { Collection, Db } from 'mongodb';
import type { Admin, SignInRules, TwoFactor } from '../entities/admin.ts';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { sessionOf } from './mongo-transaction-runner.ts';

/** `_id` cố định, nên chính database bảo đảm chỉ có một tài khoản. */
export const OWNER_ID = 'owner';
type AdminDocument = Admin & { _id: typeof OWNER_ID; loginCount: number };
const ADMIN_FIELDS = {
  _id: 0,
  username: 1,
  passwordHash: 1,
  createdAt: 1,
  updatedAt: 1,
  // Tài khoản tạo trước khi có 2 lớp không có trường này.
  twoFactor: { $ifNull: ['$twoFactor', null] },
};

export class MongoAdminRepository implements AdminRepository {
  readonly #collection: Collection<AdminDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('admins');
  }

  find(): Promise<Admin | null> {
    return this.#collection.findOne<Admin>({ _id: OWNER_ID }, { projection: ADMIN_FIELDS });
  }

  async insert(admin: Admin, transaction: Transaction): Promise<void> {
    await this.#collection.insertOne(
      { _id: OWNER_ID, ...admin, loginCount: 0 },
      { session: sessionOf(transaction) },
    );
  }

  async confirmUnchanged(
    { passwordHash, twoFactor }: SignInRules,
    transaction: Transaction,
  ): Promise<boolean> {
    const { matchedCount } = await this.#collection.updateOne(
      // So với `null` thì MongoDB nhận cả document chưa có trường này.
      { _id: OWNER_ID, passwordHash, 'twoFactor.enabledAt': twoFactor?.enabledAt ?? null },
      { $inc: { loginCount: 1 } },
      { session: sessionOf(transaction) },
    );
    return matchedCount === 1;
  }

  async setTwoFactor(twoFactor: TwoFactor | null, transaction: Transaction): Promise<void> {
    await this.#collection.updateOne(
      { _id: OWNER_ID },
      { $set: { twoFactor } },
      { session: sessionOf(transaction) },
    );
  }

  async replaceRecoveryHashes(hashes: string[], transaction: Transaction): Promise<void> {
    await this.#collection.updateOne(
      { _id: OWNER_ID, twoFactor: { $ne: null } },
      { $set: { 'twoFactor.recoveryHashes': hashes } },
      { session: sessionOf(transaction) },
    );
  }

  async useStep(step: number): Promise<boolean> {
    const { modifiedCount } = await this.#collection.updateOne(
      { _id: OWNER_ID, 'twoFactor.lastStep': { $lt: step } },
      { $set: { 'twoFactor.lastStep': step } },
    );
    return modifiedCount === 1;
  }

  async useRecoveryHash(hash: string): Promise<boolean> {
    const { modifiedCount } = await this.#collection.updateOne(
      { _id: OWNER_ID, 'twoFactor.recoveryHashes': hash },
      { $pull: { 'twoFactor.recoveryHashes': hash } },
    );
    return modifiedCount === 1;
  }

  async updatePasswordHash(
    passwordHash: string,
    updatedAt: Date,
    transaction: Transaction,
  ): Promise<void> {
    await this.#collection.updateOne(
      { _id: OWNER_ID },
      { $set: { passwordHash, updatedAt } },
      { session: sessionOf(transaction) },
    );
  }
}
