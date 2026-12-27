import { MongoClient } from 'mongodb';
import { expect, test } from 'vitest';
import { MongoDatabaseHealth } from '../../src/repositories/mongo-database-health.ts';
import { useTestDatabase } from './test-database.ts';

const { db } = useTestDatabase();

test('database đang chạy', async () => {
  expect(await new MongoDatabaseHealth(db).isReachable()).toBe(true);
});

test('database tắt: trả false trong vài giây, không ném lỗi', async () => {
  // Cổng 1 không có dịch vụ nào, giống như MongoDB đã tắt.
  const client = new MongoClient('mongodb://127.0.0.1:1/x');
  const startedAt = performance.now();
  try {
    expect(await new MongoDatabaseHealth(client.db()).isReachable()).toBe(false);
    expect(performance.now() - startedAt).toBeLessThan(5_000);
  } finally {
    await client.close();
  }
});
