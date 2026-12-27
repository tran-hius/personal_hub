import { beforeEach, expect, test } from 'vitest';
import {
  MongoTransactionRunner,
  sessionOf,
} from '../../src/repositories/mongo-transaction-runner.ts';
import { useTestDatabase } from './test-database.ts';

const { client, db } = useTestDatabase();
const transactions = new MongoTransactionRunner(client);
const articles = db.collection('articles');
const auditLogs = db.collection('audit_logs');

beforeEach(async () => {
  await articles.deleteMany({});
  await auditLogs.deleteMany({});
});

test('thành công: cả hai collection cùng được ghi, và trả về kết quả của work', async () => {
  const result = await transactions.run(async (transaction) => {
    const session = sessionOf(transaction);
    await articles.insertOne({ title: 'A' }, { session });
    await auditLogs.insertOne({ action: 'create' }, { session });
    return 'xong';
  });

  expect(result).toBe('xong');
  expect(await articles.countDocuments()).toBe(1);
  expect(await auditLogs.countDocuments()).toBe(1);
});

test('lỗi giữa chừng: không collection nào thay đổi, lỗi gốc được giữ nguyên', async () => {
  const failure = new Error('hủy có chủ đích');
  const run = transactions.run(async (transaction) => {
    const session = sessionOf(transaction);
    await articles.insertOne({ title: 'B' }, { session });
    await auditLogs.insertOne({ action: 'create' }, { session });
    throw failure;
  });

  await expect(run).rejects.toBe(failure);
  expect(await articles.countDocuments()).toBe(0);
  expect(await auditLogs.countDocuments()).toBe(0);
});

test('hai transaction cùng sửa một document: cả hai đều được tính, không mất lần nào', async () => {
  const { insertedId } = await articles.insertOne({ count: 0 });
  const increase = () =>
    transactions.run(async (transaction) => {
      const session = sessionOf(transaction);
      const current = await articles.findOne({ _id: insertedId }, { session });
      await articles.updateOne(
        { _id: insertedId },
        { $set: { count: Number(current?.count) + 1 } },
        { session },
      );
    });

  await Promise.all([increase(), increase()]);
  expect((await articles.findOne({ _id: insertedId }))?.count).toBe(2);
});
