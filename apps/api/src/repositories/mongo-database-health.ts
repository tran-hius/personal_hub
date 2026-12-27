import type { Db } from 'mongodb';
import type { DatabaseHealth } from '../interfaces/database-health.ts';

const PING_TIMEOUT_MS = 2_000;

export class MongoDatabaseHealth implements DatabaseHealth {
  readonly #db: Db;

  constructor(db: Db) {
    this.#db = db;
  }

  /**
   * Dùng `signal` vì `timeoutMS` của driver không ngắt được khi database treo.
   * Hủy hẳn lệnh thay vì chỉ thôi đợi, để kết nối được trả lại cho các truy vấn khác.
   */
  async isReachable(): Promise<boolean> {
    try {
      await this.#db.command({ ping: 1 }, { signal: AbortSignal.timeout(PING_TIMEOUT_MS) });
      return true;
    } catch {
      return false;
    }
  }
}
