import type { RefreshToken } from '../entities/refresh-token.ts';
import type { Transaction } from './transaction-runner.ts';

export interface RefreshTokenRepository {
  insert(token: RefreshToken, transaction: Transaction): Promise<void>;
  findByHash(tokenHash: string, transaction: Transaction): Promise<RefreshToken | null>;
  /** Luôn làm thay đổi token, để hai transaction cùng dùng một token bị coi là xung đột. */
  markUsed(tokenHash: string, usedAt: Date, transaction: Transaction): Promise<void>;
  /** Token còn hạn và chưa bị hủy tại `now`, kể cả token đã được thay. */
  listValid(now: Date, transaction?: Transaction): Promise<RefreshToken[]>;
  revokeFamily(familyId: string, revokedAt: Date, transaction: Transaction): Promise<void>;
  revokeAll(revokedAt: Date, transaction: Transaction): Promise<void>;
}
