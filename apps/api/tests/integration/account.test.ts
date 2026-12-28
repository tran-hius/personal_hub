import { RecordedEvents } from '../support/in-memory-security.ts';
import { beforeAll, expect, test } from 'vitest';
import { createAccountServices } from '../../src/account-container.ts';
import { ensureIndexes } from '../../src/repositories/indexes.ts';
import { createMongoRepositories } from '../../src/repositories/mongo-repositories.ts';
import { useTestDatabase } from './test-database.ts';

const OLD_PASSWORD = 'mat khau cu rat dai';
const NEW_PASSWORD = 'mat khau moi rat dai';

const { client, db } = useTestDatabase();
const repositories = createMongoRepositories(client, db);
const createServices = (auditLogs = repositories.auditLogs) =>
  createAccountServices({
    events: new RecordedEvents(),
    mailer: null,
    repositories: { ...repositories, auditLogs },
    clock: () => new Date(),
    accessTokenSecret: 's'.repeat(64),
  });
const working = createServices();
const withBrokenAudit = createServices({
  insert: () => Promise.reject(new Error('nhật ký lỗi')),
  list: () => Promise.resolve({ items: [], total: 0 }),
});

beforeAll(() => ensureIndexes(db));

test('không ghi được nhật ký thì tạo tài khoản và đặt lại mật khẩu đều bị hủy', async () => {
  const account = { username: 'hieu', password: OLD_PASSWORD };
  await expect(withBrokenAudit.accounts.create(account)).rejects.toThrow('nhật ký lỗi');
  expect(await working.accounts.exists()).toBe(false);

  await working.accounts.create(account);
  const { refreshToken } = await working.auth.login(account, { network: '10.0.0.1' });
  await expect(withBrokenAudit.accounts.resetPassword(NEW_PASSWORD)).rejects.toThrow('nhật ký lỗi');
  await working.auth.refresh({ refreshToken });
  await working.auth.login(account, { network: '10.0.0.1' });
});
