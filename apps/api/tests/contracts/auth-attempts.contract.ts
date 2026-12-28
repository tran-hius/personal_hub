import { expect, test } from 'vitest';
import type {
  AttemptPolicy,
  AuthAttemptRepository,
} from '../../src/interfaces/auth-attempt-repository.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const POLICY: AttemptPolicy = {
  limit: 5,
  windowMs: 15 * MINUTE,
  blockMs: [15 * MINUTE, HOUR, 6 * HOUR],
};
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

  /** Dùng hết 5 lượt, trả về thời gian phải đợi tính bằng phút. */
  const blockAt = async (key: string, now: Date) => {
    for (let i = 0; i < POLICY.limit; i++) expect((await reserve(key, now)).allowed).toBe(true);
    const denied = await reserve(key, now);
    if (denied.allowed) throw new Error('đáng lẽ phải bị khóa');
    return (denied.retryAt.getTime() - now.getTime()) / MINUTE;
  };
  const after = (now: Date, milliseconds: number) => new Date(now.getTime() + milliseconds);

  test('tái phạm thì khóa lâu dần, tới bậc cuối thì giữ nguyên', async () => {
    const key = newKey();
    let now = START;
    for (const minutes of [15, 60, 360, 360]) {
      expect(await blockAt(key, now)).toBe(minutes);
      now = after(now, minutes * MINUTE);
    }
  });

  test('hết khóa 24 giờ mà không tái phạm thì về lại bậc đầu', async () => {
    const key = newKey();
    await blockAt(key, START);
    const almost = after(START, 15 * MINUTE + 24 * HOUR - 1);
    expect(await blockAt(key, almost)).toBe(60);
    expect(await blockAt(key, after(almost, HOUR + 24 * HOUR))).toBe(15);
  });

  test('xem trước lúc hết khóa mà không mất lượt', async () => {
    const key = newKey();
    const blockedUntil = (now: Date) => repository().blockedUntil(key, now, POLICY.limit);
    expect(await blockedUntil(START)).toBeNull();
    for (let i = 0; i < 4; i++) await reserve(key);
    expect(await blockedUntil(START)).toBeNull();
    expect(await reserve(key)).toEqual({ allowed: true, attemptsLeft: 0 });
    const end = at(15 * MINUTE);
    expect(await blockedUntil(START)).toEqual(end);
    expect(await blockedUntil(end)).toBeNull();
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
