import { randomUUID } from 'node:crypto';
import { RefreshToken, type RefreshTokenStatus } from '../entities/refresh-token.ts';
import type { SignInRules } from '../entities/admin.ts';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { RefreshTokenRepository } from '../interfaces/refresh-token-repository.ts';
import type { Transaction, TransactionRunner } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { createToken, hashToken } from '../utils/random-token.ts';

export const REFRESH_TOKEN_SECONDS = 7 * 24 * 60 * 60;

export type StartedSession = { refreshToken: string; sessionId: string };
export type RenewResult =
  ({ status: 'renewed' } & StartedSession) | { status: 'reused' | 'invalid' };

type Dependencies = {
  admins: AdminRepository;
  refreshTokens: RefreshTokenRepository;
  transactions: TransactionRunner;
  clock: Clock;
};

/** Vòng đời của refresh token. Database chỉ giữ bản băm, bản gốc chỉ trả về đúng một lần. */
export class SessionService {
  readonly #admins: AdminRepository;
  readonly #refreshTokens: RefreshTokenRepository;
  readonly #transactions: TransactionRunner;
  readonly #clock: Clock;

  constructor({ admins, refreshTokens, transactions, clock }: Dependencies) {
    this.#admins = admins;
    this.#refreshTokens = refreshTokens;
    this.#transactions = transactions;
    this.#clock = clock;
  }

  /**
   * Mở phiên cho người vừa nhập đúng mật khẩu ứng với `passwordHash`.
   * Trả `null` nếu mật khẩu vừa bị đổi trong lúc đang kiểm tra.
   */
  start(rules: SignInRules, device: string): Promise<StartedSession | null> {
    return this.#transactions.run(async (transaction) => {
      const isCurrent = await this.#admins.confirmUnchanged(rules, transaction);
      if (!isCurrent) return null;
      return this.#issue({ familyId: randomUUID(), device, startedAt: this.#clock() }, transaction);
    });
  }

  /** Đọc và ghi trong một transaction, nên đăng xuất cùng lúc với gia hạn không để sót token nào. */
  renew(refreshToken: string): Promise<RenewResult> {
    return this.#transactions.run(async (transaction) => {
      const now = this.#clock();
      const token = await this.#refreshTokens.findByHash(hashToken(refreshToken), transaction);
      const status = token?.statusAt(now) ?? 'invalid';
      if (!token || status === 'invalid') return { status: 'invalid' };

      if (status === 'reused') {
        await this.#refreshTokens.revokeFamily(token.familyId, now, transaction);
        return { status };
      }
      await this.#refreshTokens.markUsed(token.tokenHash, token.usedAt ?? now, transaction);
      return { status: 'renewed', ...(await this.#issue(token, transaction)) };
    });
  }

  /** Kết thúc cả chuỗi phiên. Trả về trạng thái của token lúc được gửi tới. */
  end(refreshToken: string): Promise<RefreshTokenStatus> {
    return this.#transactions.run(async (transaction) => {
      const now = this.#clock();
      const token = await this.#refreshTokens.findByHash(hashToken(refreshToken), transaction);
      const status = token?.statusAt(now) ?? 'invalid';
      if (token && status !== 'invalid') {
        await this.#refreshTokens.revokeFamily(token.familyId, now, transaction);
      }
      return status;
    });
  }

  async #issue(
    { familyId, device, startedAt }: Pick<RefreshToken, 'familyId' | 'device' | 'startedAt'>,
    transaction: Transaction,
  ): Promise<StartedSession> {
    const refreshToken = createToken();
    const expiresAt = new Date(this.#clock().getTime() + REFRESH_TOKEN_SECONDS * 1000);
    await this.#refreshTokens.insert(
      new RefreshToken({
        tokenHash: hashToken(refreshToken),
        familyId,
        device,
        startedAt,
        expiresAt,
      }),
      transaction,
    );
    return { refreshToken, sessionId: familyId };
  }
}
