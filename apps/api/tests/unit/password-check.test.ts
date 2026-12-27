import { beforeEach, expect, test, vi } from 'vitest';
import { PasswordCheckService } from '../../src/services/password-check.service.ts';
import type { AppError } from '../../src/utils/app-error.ts';
import { verifyPassword } from '../../src/utils/password-hash.ts';
import { createInMemoryRepositories } from '../support/in-memory-repositories.ts';

const COMPARE_MS = 10;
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

let service: PasswordCheckService;
const check = (password: string, attemptKey = 'login:a') =>
  service.check({ attemptKey, password }).then(
    ({ admin }) => (admin ? 'đúng' : 'sai'),
    (error: AppError) => error.code,
  );
const count = (results: string[], value: string) =>
  results.filter((result) => result === value).length;

beforeEach(async () => {
  vi.mocked(verifyPassword).mockClear();
  mostRunning = 0;
  const { admins, authAttempts } = createInMemoryRepositories();
  const now = new Date();
  await admins.insert({ username: 'hieu', passwordHash: 'băm', createdAt: now, updatedAt: now });
  service = new PasswordCheckService(admins, authAttempts, () => now);
});

test('100 yêu cầu cùng lúc: đúng 5 lần được đem so mật khẩu', async () => {
  const results = await Promise.all(Array.from({ length: 100 }, () => check('sai')));
  expect(verifyPassword).toHaveBeenCalledTimes(5);
  expect(count(results, 'sai')).toBe(5);
  expect(count(results, 'TOO_MANY_ATTEMPTS')).toBe(17);
  expect(count(results, 'RATE_LIMITED')).toBe(78);
});

test('đã hết lượt thì mật khẩu đúng cũng không được đem so', async () => {
  for (let i = 0; i < 5; i++) await check('sai');
  expect(await check('đúng')).toBe('TOO_MANY_ATTEMPTS');
  expect(verifyPassword).toHaveBeenCalledTimes(5);
});

test('không bao giờ có quá 2 lần so mật khẩu cùng lúc, và xong việc thì hàng đợi trống', async () => {
  const checkMany = () =>
    Promise.all(Array.from({ length: 22 }, (_, i) => check('đúng', `login:${i}`)));
  expect(count(await checkMany(), 'đúng')).toBe(22);
  expect(mostRunning).toBe(2);
  expect(count(await checkMany(), 'đúng')).toBe(22);
});

test('bị từ chối vì hàng đợi đầy thì không mất lượt', async () => {
  const others = Array.from({ length: 22 }, (_, i) => check('đúng', `login:${i}`));
  expect(await check('sai', 'login:chu-trang')).toBe('RATE_LIMITED');
  await Promise.all(others);
  for (let i = 0; i < 5; i++) expect(await check('sai', 'login:chu-trang')).toBe('sai');
});
