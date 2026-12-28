import type { KnownDevice } from '../entities/known-device.ts';
import type { Transaction } from './transaction-runner.ts';

export interface KnownDeviceRepository {
  isKnown(tokenHash: string, now: Date): Promise<boolean>;
  /** Thêm mới, hoặc gia hạn thiết bị đã có. Chỉ giữ `keep` thiết bị dùng gần đây nhất. */
  save(device: KnownDevice, keep: number): Promise<void>;
  clear(transaction: Transaction): Promise<void>;
}
