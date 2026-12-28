import type { DeviceSession } from '@personal-hub/shared';
import type { RefreshToken } from '../entities/refresh-token.ts';
import type { KnownDeviceRepository } from '../interfaces/known-device-repository.ts';
import type { RefreshTokenRepository } from '../interfaces/refresh-token-repository.ts';
import type { Transaction, TransactionRunner } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import type { AuditService } from './audit.service.ts';
import { REFRESH_TOKEN_SECONDS } from './session.service.ts';

type Dependencies = {
  refreshTokens: RefreshTokenRepository;
  knownDevices: KnownDeviceRepository;
  transactions: TransactionRunner;
  audit: AuditService;
  clock: Clock;
};

/** Token cấp gần nhất của mỗi chuỗi, tức là lần gần nhất thiết bị đó gia hạn. */
function latestOfEachFamily(tokens: RefreshToken[]): RefreshToken[] {
  const latest = new Map<string, RefreshToken>();
  for (const token of tokens) {
    const known = latest.get(token.familyId);
    if (!known || known.expiresAt < token.expiresAt) latest.set(token.familyId, token);
  }
  return [...latest.values()].sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime());
}

type Choose = (ids: string[]) => string[];

/**
 * Phiên gọi lệnh này phải còn hiệu lực. Nếu không, một thiết bị vừa bị đăng xuất từ xa vẫn dùng được
 * access token cũ để đăng xuất ngược chủ trang. Token chưa có mã phiên thì trang quản trị tự gia hạn.
 */
const othersThan =
  (currentId: string | null): Choose =>
  (ids) => {
    if (currentId === null || !ids.includes(currentId)) throw new AppError('UNAUTHENTICATED');
    return ids.filter((id) => id !== currentId);
  };

/** Các thiết bị đang đăng nhập, và việc đăng xuất chúng từ xa. */
export class DeviceSessionService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async list(currentId: string | null): Promise<DeviceSession[]> {
    const { refreshTokens, clock } = this.#dependencies;
    const tokens = latestOfEachFamily(await refreshTokens.listValid(clock()));
    return tokens.map(({ familyId, device, startedAt, expiresAt }) => ({
      id: familyId,
      device,
      startedAt: startedAt?.toISOString() ?? null,
      lastUsedAt: new Date(expiresAt.getTime() - REFRESH_TOKEN_SECONDS * 1000).toISOString(),
      isCurrent: familyId === currentId,
    }));
  }

  /** Token chưa có mã phiên thì trang quản trị tự gia hạn rồi gửi lại. */
  identify(id: string | null): string {
    if (id === null) throw new AppError('UNAUTHENTICATED');
    return id;
  }

  /** Phiên còn đăng nhập hay không, kể cả khi access token của nó chưa hết hạn. */
  async isActive(id: string): Promise<boolean> {
    const { refreshTokens, clock } = this.#dependencies;
    return (await refreshTokens.listValid(clock())).some(({ familyId }) => familyId === id);
  }

  /** Access token của thiết bị đó còn dùng được tối đa 15 phút, vì hệ thống không lưu access token. */
  async revoke(id: string): Promise<void> {
    await this.#revoke((ids) => {
      if (!ids.includes(id)) throw new AppError('NOT_FOUND');
      return [id];
    });
  }

  async revokeOthers(currentId: string | null): Promise<void> {
    await this.#revoke(othersThan(currentId));
  }

  /** Như `revokeOthers`, nhưng nằm trong transaction của một thay đổi khác và không ghi nhật ký riêng. */
  async endOthers(currentId: string | null, transaction: Transaction): Promise<void> {
    await this.#end(othersThan(currentId), transaction);
  }

  async #revoke(choose: Choose): Promise<void> {
    const { transactions, audit } = this.#dependencies;
    await transactions.run(async (transaction) => {
      if (!(await this.#end(choose, transaction))) return;
      await audit.record(
        { action: 'session_revoke', actor: 'owner', result: 'success' },
        transaction,
      );
    });
  }

  /** Trả về có thiết bị nào bị đăng xuất không. */
  async #end(choose: Choose, transaction: Transaction): Promise<boolean> {
    const { refreshTokens, knownDevices, clock } = this.#dependencies;
    const now = clock();
    const tokens = await refreshTokens.listValid(now, transaction);
    const endedIds = choose([...new Set(tokens.map(({ familyId }) => familyId))]);
    for (const id of endedIds) await refreshTokens.revokeFamily(id, now, transaction);
    // Không biết mã nào của thiết bị nào, nên quên hết, kể cả khi không còn phiên nào khác: kẻ từng vào được
    // có thể đã tự đăng xuất mà vẫn giữ mã. Phiên còn lại tự nhận mã mới ở lần gia hạn tới.
    await knownDevices.clear(transaction);
    return endedIds.length > 0;
  }
}
