import type { Collection, Db } from 'mongodb';
import {
  STRIKE_MEMORY_MS,
  type AttemptPolicy,
  type AttemptReservation,
  type AuthAttemptRepository,
} from '../interfaces/auth-attempt-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { sessionOf } from './mongo-transaction-runner.ts';

type AttemptDocument = {
  _id: string;
  failures: number;
  /** Lúc được đếm lại từ đầu, cũng là lúc hết bị khóa. */
  resetAt: Date;
  /** Số lần đã bị khóa, còn nhớ tới `expiresAt`. */
  strikes: number;
  /** Lúc MongoDB được tự xóa document. */
  expiresAt: Date;
  /** Lần gọi gần nhất có được phép không, để đọc kết quả ngay từ thao tác nguyên tử. */
  allowed: boolean;
};

export class MongoAuthAttemptRepository implements AuthAttemptRepository {
  readonly #collection: Collection<AttemptDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('auth_attempts');
  }

  async reserve(key: string, now: Date, policy: AttemptPolicy): Promise<AttemptReservation> {
    const document = await this.#collection.findOneAndUpdate(
      { _id: key },
      reservation(now, policy),
      { upsert: true, returnDocument: 'after' },
    );
    if (!document) throw new Error('MongoDB không trả về số lần thử');

    return document.allowed
      ? { allowed: true, attemptsLeft: policy.limit - document.failures }
      : { allowed: false, retryAt: document.resetAt };
  }

  async blockedUntil(key: string, now: Date, limit: number): Promise<Date | null> {
    const document = await this.#collection.findOne({
      _id: key,
      failures: { $gte: limit },
      resetAt: { $gt: now },
    });
    return document?.resetAt ?? null;
  }

  async clear(key: string): Promise<void> {
    await this.#collection.deleteOne({ _id: key });
  }

  async clearAll(transaction: Transaction): Promise<void> {
    await this.#collection.deleteMany({}, { session: sessionOf(transaction) });
  }
}

const later = (now: Date, milliseconds: number) => new Date(now.getTime() + milliseconds);

/**
 * Tính ngay trong MongoDB, vì đọc ra rồi ghi lại thì hai yêu cầu cùng lúc sẽ thấy cùng một số đếm.
 * Mỗi bước chỉ thấy kết quả của bước trước, nên phải tách ra.
 */
export function reservation(now: Date, { limit, windowMs, blockMs }: AttemptPolicy) {
  const [failures, strikes] = [
    { $cond: [{ $gt: ['$resetAt', now] }, '$failures', 0] },
    { $cond: [{ $gt: ['$expiresAt', now] }, { $ifNull: ['$strikes', 0] }, 0] },
  ];
  const isLastAttempt = { $and: ['$allowed', { $eq: ['$failures', limit] }] };
  const blockedUntil = {
    $arrayElemAt: [
      blockMs.map((duration) => later(now, duration)),
      { $min: ['$strikes', blockMs.length - 1] },
    ],
  };
  const resetAt = {
    $cond: [isLastAttempt, blockedUntil, { $cond: ['$allowed', later(now, windowMs), '$resetAt'] }],
  };
  return [
    { $set: { failures, strikes, allowed: { $lt: [failures, limit] } } },
    { $set: { failures: { $cond: ['$allowed', { $add: ['$failures', 1] }, '$failures'] } } },
    {
      $set: {
        resetAt,
        strikes: { $cond: [isLastAttempt, { $add: ['$strikes', 1] }, '$strikes'] },
      },
    },
    {
      $set: {
        expiresAt: {
          $cond: [{ $gt: ['$strikes', 0] }, { $add: ['$resetAt', STRIKE_MEMORY_MS] }, '$resetAt'],
        },
      },
    },
  ];
}
