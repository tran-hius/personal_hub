import { beforeAll, describe, expect, test } from 'vitest';
import { ensureIndexes } from '../../src/repositories/indexes.ts';
import { createMongoRepositories } from '../../src/repositories/mongo-repositories.ts';
import { describeAdmins } from '../contracts/admins.contract.ts';
import { describeAuthAttempts } from '../contracts/auth-attempts.contract.ts';
import { describeKnownDevices } from '../contracts/known-devices.contract.ts';
import { describeRefreshTokens } from '../contracts/refresh-tokens.contract.ts';
import { useTestDatabase } from './test-database.ts';

const { client, db } = useTestDatabase();
const repositories = createMongoRepositories(client, db);
const NOW = new Date('2026-12-27T02:00:00.000Z');

beforeAll(async () => {
  await ensureIndexes(db);
});

describe('số lần sai mật khẩu', () => {
  describeAuthAttempts(() => repositories.authAttempts);
});
describe('thiết bị quen', () => {
  describeKnownDevices(() => repositories);
});
describe('refresh token', () => {
  describeRefreshTokens(() => repositories);
});

describe('tài khoản', () => {
  describeAdmins(() => repositories);
});

test('nhật ký ghi cùng transaction thì mất theo khi transaction bị hủy', async () => {
  const { auditLogs, transactions } = repositories;
  const entry = {
    action: 'login',
    actor: 'owner',
    result: 'success',
    target: null,
    at: NOW,
  } as const;
  await auditLogs.insert(entry);
  await transactions
    .run(async (transaction) => {
      await auditLogs.insert(entry, transaction);
      throw new Error('hủy');
    })
    .catch(() => undefined);

  const saved = await db
    .collection('audit_logs')
    .find({}, { projection: { _id: 0 } })
    .toArray();
  expect(saved).toEqual([
    {
      action: 'login',
      actor: 'owner',
      targetId: null,
      targetTitle: null,
      result: 'success',
      at: NOW,
    },
  ]);
});

test('tài khoản tạo trước khi có 2 lớp đọc ra là đang tắt, và bật được', async () => {
  const { admins, transactions } = repositories;
  await db.collection('admins').updateOne({}, { $unset: { twoFactor: 1 } });
  expect((await admins.find())?.twoFactor).toBeNull();
  const twoFactor = { sealedSecret: 'k', recoveryHashes: [], lastStep: 1, enabledAt: NOW };
  await transactions.run((transaction) => admins.setTwoFactor(twoFactor, transaction));
  expect((await admins.find())?.twoFactor).toEqual(twoFactor);
});
