import type { Collection, Db } from 'mongodb';
import type {
  AttemptPolicy,
  AttemptReservation,
  AuthAttemptRepository,
} from '../interfaces/auth-attempt-repository.ts';

type AttemptDocument = {
  _id: string;
  failures: number;
  /** Vừa là lúc hết bị chặn, vừa là lúc MongoDB được tự xóa document. */
  expiresAt: Date;
  /** Lần gọi gần nhất có được phép không, để đọc kết quả ngay từ thao tác nguyên tử. */
  allowed: boolean;
};

export class MongoAuthAttemptRepository implements AuthAttemptRepository {
  readonly #collection: Collection<AttemptDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('auth_attempts');
  }

  async reserve(
    key: string,
    now: Date,
    { limit, windowMs }: AttemptPolicy,
  ): Promise<AttemptReservation> {
    const document = await this.#collection.findOneAndUpdate(
      { _id: key },
      reservation(now, { limit, windowMs }),
      { upsert: true, returnDocument: 'after' },
    );
    if (!document) throw new Error('MongoDB không trả về số lần thử');

    return document.allowed
      ? { allowed: true, attemptsLeft: limit - document.failures }
      : { allowed: false, retryAt: document.expiresAt };
  }

  async clear(key: string): Promise<void> {
    await this.#collection.deleteOne({ _id: key });
  }
}

/** Tính ngay trong MongoDB, vì đọc ra rồi ghi lại thì hai yêu cầu cùng lúc sẽ thấy cùng một số đếm. */
export function reservation(now: Date, { limit, windowMs }: AttemptPolicy) {
  const failures = { $cond: [{ $gt: ['$expiresAt', now] }, '$failures', 0] };
  const allowed = { $lt: [failures, limit] };
  return [
    {
      $set: {
        allowed,
        failures: { $cond: [allowed, { $add: [failures, 1] }, '$failures'] },
        expiresAt: { $cond: [allowed, new Date(now.getTime() + windowMs), '$expiresAt'] },
      },
    },
  ];
}
