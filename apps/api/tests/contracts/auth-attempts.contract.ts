import { expect, test } from 'vitest';
import type { AuthAttemptRepository } from '../../src/interfaces/auth-attempt-repository.ts';

const POLICY = { limit: 5, windowMs: 15 * 60_000 };
const START = new Date('2026-12-27T02:00:00.000Z');
const at = (milliseconds: number) => new Date(START.getTime() + milliseconds);

/** Cùng một bộ test cho bản giả và bản MongoDB, để bản giả không bao giờ khác bản thật. */
export function describeAuthAttempts(repository: () => AuthAttemptRepository) {
  let keyNumber = 0;
  const newKey = () => `login:${++keyNumber}`;
  const reserve = (key: string, now = START) => repository().reserve(key, now, POLICY);

  test('cho đúng 5 lượt rồi chặn tới khi đủ 15 phút từ lượt cuối', async () => {
    const key = newKey();
    for (const attemptsLeft of [4, 3, 2, 1, 0]) {
      expect(await reserve(key, at(attemptsLeft))).toEqual({ allowed: true, attemptsLeft });
    }
    const retryAt = at(POLICY.windowMs);
    expect(await reserve(key, at(1_000))).toEqual({ allowed: false, retryAt });
    // Thử lại trong lúc bị chặn không làm thời gian chờ dài thêm.
    expect(await reserve(key, at(POLICY.windowMs - 1))).toEqual({ allowed: false, retryAt });
    expect(await reserve(key, retryAt)).toEqual({ allowed: true, attemptsLeft: 4 });
  });

  test('100 yêu cầu cùng lúc chỉ được đúng 5 lượt', async () => {
    const key = newKey();
    const results = await Promise.all(Array.from({ length: 100 }, () => reserve(key)));
    expect(results.filter(({ allowed }) => allowed)).toHaveLength(5);
  });

  test('15 phút không sai lần nào thì đếm lại từ đầu', async () => {
    const key = newKey();
    await reserve(key);
    await reserve(key, at(1_000));
    expect(await reserve(key, at(1_000 + POLICY.windowMs))).toEqual({
      allowed: true,
      attemptsLeft: 4,
    });
  });

  test('xóa số đếm và mỗi khóa đếm riêng', async () => {
    const [first, second] = [newKey(), newKey()];
    await reserve(first);
    await reserve(first);
    expect(await reserve(second)).toEqual({ allowed: true, attemptsLeft: 4 });
    await repository().clear(first);
    expect(await reserve(first)).toEqual({ allowed: true, attemptsLeft: 4 });
  });
}
