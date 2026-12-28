import type { DeviceSession } from '@personal-hub/shared';
import type { RefreshToken } from '../entities/refresh-token.ts';
import type { KnownDeviceRepository } from '../interfaces/known-device-repository.ts';
import type { RefreshTokenRepository } from '../interfaces/refresh-token-repository.ts';
import type { TransactionRunner } from '../interfaces/transaction-runner.ts';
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

  /**
   * Phiên gọi lệnh này phải còn hiệu lực. Nếu không, một thiết bị vừa bị đăng xuất từ xa vẫn dùng được
   * access token cũ để đăng xuất ngược chủ trang. Token chưa có mã phiên thì trang quản trị tự gia hạn.
   */
  async revokeOthers(currentId: string | null): Promise<void> {
    await this.#revoke((ids) => {
      if (currentId === null || !ids.includes(currentId)) throw new AppError('UNAUTHENTICATED');
      return ids.filter((id) => id !== currentId);
    });
  }

  async #revoke(choose: (ids: string[]) => string[]): Promise<void> {
    const { refreshTokens, knownDevices, transactions, audit, clock } = this.#dependencies;
    await transactions.run(async (transaction) => {
      const now = clock();
      const tokens = await refreshTokens.listValid(now, transaction);
      const revokedIds = choose([...new Set(tokens.map(({ familyId }) => familyId))]);
      if (revokedIds.length === 0) return;
      for (const id of revokedIds) await refreshTokens.revokeFamily(id, now, transaction);
      // Không biết mã nào của thiết bị nào, nên quên hết. Phiên còn lại tự nhận mã mới ở lần gia hạn tới.
      await knownDevices.clear(transaction);
      await audit.record(
        { action: 'session_revoke', actor: 'owner', result: 'success' },
        transaction,
      );
    });
  }
}
