import { RecordedEvents } from '../support/in-memory-security.ts';
import { beforeEach, expect, test, vi } from 'vitest';
import { PasswordCheckService } from '../../src/services/password-check.service.ts';
import { PasswordGuard } from '../../src/services/password-guard.service.ts';
import type { AppError } from '../../src/utils/app-error.ts';
import { verifyPassword } from '../../src/utils/password-hash.ts';
import { createInMemoryRepositories } from '../support/in-memory-repositories.ts';

const COMPARE_MS = 10;
/** Một lượt đang chạy và 10 lượt xếp hàng, cho mỗi hàng. */
const QUEUE = 11;
let running = 0;
let mostRunning = 0;

vi.mock('../../src/utils/password-hash.ts', () => ({
  hashPassword: () => Promise.resolve('băm'),
  verifyPassword: vi.fn(async (password: string) => {
    mostRunning = Math.max(mostRunning, ++running);
    await new Promise((resolve) => setTimeout(resolve, COMPARE_MS));
    running--;
    return password === 'đúng';
  }),
}));

type From = { network?: string; device?: string | null };
let service: PasswordCheckService;
let guard: PasswordGuard;
let now: Date;
const check = (password: string, { network = 'a', device = null }: From = {}) =>
  service.check({ limit: guard.forLogin(network, device), password }).then(
    ({ admin }) => (admin ? 'đúng' : 'sai'),
    (error: AppError) => error.code,
  );
const count = (results: string[], value: string) =>
  results.filter((result) => result === value).length;
const together = (total: number, start: (index: number) => Promise<string>) =>
  Promise.all(Array.from({ length: total }, (_, index) => start(index)));

beforeEach(async () => {
  vi.mocked(verifyPassword).mockClear();
  mostRunning = 0;
  const { admins, authAttempts } = createInMemoryRepositories();
  now = new Date();
  await admins.insert({
    username: 'hieu',
    passwordHash: 'băm',
    createdAt: now,
    updatedAt: now,
    twoFactor: null,
  });
  service = new PasswordCheckService(admins);
  guard = new PasswordGuard(authAttempts, () => now, new RecordedEvents());
});

test('100 yêu cầu cùng lúc từ một địa chỉ: đúng 5 lần được đem so mật khẩu', async () => {
  const results = await together(100, () => check('sai'));
  expect(verifyPassword).toHaveBeenCalledTimes(5);
  expect(count(results, 'sai')).toBe(5);
  expect(count(results, 'TOO_MANY_ATTEMPTS')).toBe(QUEUE - 5);
  expect(count(results, 'RATE_LIMITED')).toBe(100 - QUEUE);
});

test('200 địa chỉ lạ, từng đợt cùng lúc: cả đám chỉ được đúng 30 lần so mật khẩu', async () => {
  const results: string[] = [];
  for (let wave = 0; wave < 20; wave++)
    results.push(...(await together(10, (i) => check('sai', { network: `${wave}.${i}` }))));
  expect(verifyPassword).toHaveBeenCalledTimes(30);
  expect(count(results, 'TOO_MANY_ATTEMPTS')).toBe(170);
});

test('đã hết lượt thì mật khẩu đúng cũng không được đem so', async () => {
  for (let i = 0; i < 5; i++) await check('sai');
  expect(await check('đúng')).toBe('TOO_MANY_ATTEMPTS');
  expect(verifyPassword).toHaveBeenCalledTimes(5);
});

test('không bao giờ có quá 2 lần so mật khẩu cùng lúc, và xong việc thì hàng đợi trống', async () => {
  const both = () =>
    together(2 * QUEUE, (i) =>
      check('đúng', { network: `${i}`, device: i % 2 === 0 ? `máy-${i}` : null }),
    );
  expect(count(await both(), 'đúng')).toBe(2 * QUEUE);
  expect(mostRunning).toBe(2);
  expect(count(await both(), 'đúng')).toBe(2 * QUEUE);
});

test('người lạ chiếm hết hàng đợi: thiết bị quen vẫn được so mật khẩu', async () => {
  const strangers = together(QUEUE, (i) => check('sai', { network: `${i}` }));
  expect(await check('đúng', { network: 'z' })).toBe('RATE_LIMITED');
  expect(await check('đúng', { network: 'z', device: 'máy của tôi' })).toBe('đúng');
  await strangers;
});

test('bị từ chối vì hàng đợi đầy hoặc trần chung thì không mất lượt riêng', async () => {
  const strangers = together(QUEUE, (i) => check('sai', { network: `${i}` }));
  expect(await check('sai', { network: 'chủ trang' })).toBe('RATE_LIMITED');
  await strangers;
  for (let i = QUEUE; i < 30; i++) await check('sai', { network: `${i}` });
  for (let i = 0; i < 9; i++)
    expect(await check('sai', { network: 'chủ trang' })).toBe('TOO_MANY_ATTEMPTS');

  now = new Date(now.getTime() + 60 * 60_000);
  // Vẫn là lần khóa thứ nhất, tức là các lượt bị từ chối ở trên không bị tính.
  expect(await blocksOf({ network: 'chủ trang' }, 1)).toEqual([15]);
});

test('một địa chỉ đã bị khóa cứ thử tiếp cũng không dùng hết lượt chung', async () => {
  for (let i = 0; i < 100; i++) await check('sai', { network: 'kẻ phá' });
  expect(await check('đúng', { network: 'chủ trang' })).toBe('đúng');
});

/** Dùng hết lượt rồi trả về số phút phải đợi, lặp lại qua từng lần khóa. */
async function blocksOf(from: From, times: number): Promise<number[]> {
  const minutes: number[] = [];
  for (let round = 0; round < times; round++) {
    for (let i = 0; i < 5; i++) await check('sai', from);
    const limit = guard.forLogin(from.network ?? '', from.device ?? null);
    const error = await limit.reserve().catch((reason: unknown) => reason as AppError);
    const { retryAfterSeconds } = (error as AppError).details as { retryAfterSeconds: number };
    minutes.push(retryAfterSeconds / 60);
    now = new Date(now.getTime() + retryAfterSeconds * 1000);
  }
  return minutes;
}

test('mức khóa thật: địa chỉ lạ lâu dần tới 24 giờ, thiết bị quen nhiều nhất 1 giờ', async () => {
  // Mỗi đợt chỉ 5 lần và cách nhau từ 1 giờ sau hai đợt đầu, nên không chạm lượt chung.
  expect(await blocksOf({ network: 'x' }, 5)).toEqual([15, 60, 360, 1440, 1440]);
  expect(await blocksOf({ device: 'máy của tôi' }, 3)).toEqual([15, 60, 60]);
});

test('đăng nhập đúng không xóa bộ đếm chung, vì người khác có thể vẫn đang dò', async () => {
  for (let i = 0; i < 29; i++) await check('sai', { network: `${i}` });
  expect(await check('đúng', { network: 'chủ trang' })).toBe('đúng');
  expect(await check('sai', { network: 'mới' })).toBe('TOO_MANY_ATTEMPTS');
});
