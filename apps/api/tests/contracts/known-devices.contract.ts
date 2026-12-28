import { beforeEach, expect, test } from 'vitest';
import type { Repositories } from '../../src/interfaces/repositories.ts';

type Used = Pick<Repositories, 'knownDevices' | 'transactions'>;
const START = new Date('2026-12-27T02:00:00.000Z');
const at = (milliseconds: number) => new Date(START.getTime() + milliseconds);
const KEEP = 3;

export function describeKnownDevices(repositories: () => Used) {
  const devices = () => repositories().knownDevices;
  const save = (tokenHash: string, usedAt: number) =>
    devices().save({ tokenHash, lastUsedAt: at(usedAt), expiresAt: at(usedAt + 1_000) }, KEEP);
  const clear = () =>
    repositories().transactions.run((transaction) => devices().clear(transaction));

  beforeEach(clear);

  test('nhận ra thiết bị đã lưu tới lúc hết hạn, dùng lại thì được gia hạn', async () => {
    await save('a', 0);
    expect(await devices().isKnown('a', at(999))).toBe(true);
    expect(await devices().isKnown('a', at(1_000))).toBe(false);
    expect(await devices().isKnown('b', START)).toBe(false);
    await save('a', 500);
    expect(await devices().isKnown('a', at(1_499))).toBe(true);
  });

  test('quá số thiết bị thì bỏ cái lâu không dùng nhất', async () => {
    for (const [index, name] of ['a', 'b', 'c'].entries()) await save(name, index);
    await save('a', 10);
    await save('d', 11);
    const known = await Promise.all(
      ['a', 'b', 'c', 'd'].map((name) => devices().isKnown(name, at(12))),
    );
    expect(known).toEqual([true, false, true, true]);
  });

  test('quên hết', async () => {
    await save('a', 0);
    await clear();
    expect(await devices().isKnown('a', START)).toBe(false);
  });
}
