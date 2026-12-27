import { randomUUID } from 'node:crypto';
import { expect, test } from 'vitest';
import { RefreshToken } from '../../src/entities/refresh-token.ts';
import type { RefreshTokenRepository } from '../../src/interfaces/refresh-token-repository.ts';
import type { TransactionRunner } from '../../src/interfaces/transaction-runner.ts';

const NOW = new Date('2026-12-27T02:00:00.000Z');
const LATER = new Date('2026-12-27T03:00:00.000Z');

type Subject = { refreshTokens: RefreshTokenRepository; transactions: TransactionRunner };

export function describeRefreshTokens(subject: () => Subject) {
  const newToken = (familyId: string = randomUUID()) =>
    new RefreshToken({
      tokenHash: randomUUID(),
      familyId,
      device: 'Chrome trên Windows',
      startedAt: NOW,
      expiresAt: LATER,
    });
  const insert = (...tokens: RefreshToken[]) =>
    subject().transactions.run(async (transaction) => {
      for (const token of tokens) await subject().refreshTokens.insert(token, transaction);
    });
  const find = ({ tokenHash }: RefreshToken) =>
    subject().transactions.run((transaction) =>
      subject().refreshTokens.findByHash(tokenHash, transaction),
    );

  test('lưu rồi đọc lại đúng, token lạ trả null', async () => {
    const token = newToken();
    await insert(token);
    expect(await find(token)).toEqual(token);
    expect(await find(newToken())).toBeNull();
  });

  test('đánh dấu đã dùng', async () => {
    const token = newToken();
    await insert(token);
    await subject().transactions.run((transaction) =>
      subject().refreshTokens.markUsed(token.tokenHash, NOW, transaction),
    );
    expect(await find(token)).toEqual(token.with({ usedAt: NOW }));
  });

  test('hủy cả chuỗi phiên, không đụng tới chuỗi khác', async () => {
    const [first, other] = [newToken(), newToken()];
    const second = newToken(first.familyId);
    await insert(first, second, other);
    await subject().transactions.run((transaction) =>
      subject().refreshTokens.revokeFamily(first.familyId, NOW, transaction),
    );
    expect((await find(first))?.revokedAt).toEqual(NOW);
    expect((await find(second))?.revokedAt).toEqual(NOW);
    expect((await find(other))?.revokedAt).toBeNull();
  });

  test('chỉ liệt kê token còn hạn và chưa bị hủy, kể cả token đã dùng', async () => {
    const [used, revoked] = [newToken(), newToken()];
    await insert(used, revoked);
    await subject().transactions.run(async (transaction) => {
      await subject().refreshTokens.markUsed(used.tokenHash, NOW, transaction);
      await subject().refreshTokens.revokeFamily(revoked.familyId, NOW, transaction);
    });
    const valid = await subject().refreshTokens.listValid(NOW);
    const families = valid.map(({ familyId }) => familyId);
    expect(families).toContain(used.familyId);
    expect(families).not.toContain(revoked.familyId);
    expect(await subject().refreshTokens.listValid(LATER)).toEqual([]);
  });

  test('hủy mọi phiên', async () => {
    const tokens = [newToken(), newToken()];
    await insert(...tokens);
    await subject().transactions.run((transaction) =>
      subject().refreshTokens.revokeAll(NOW, transaction),
    );
    for (const token of tokens) expect((await find(token))?.revokedAt).toEqual(NOW);
  });
}
