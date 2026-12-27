import { randomUUID } from 'node:crypto';
import { MongoClient, type Db } from 'mongodb';
import { afterAll, beforeAll } from 'vitest';

const LOCAL_HOSTS = ['127.0.0.1', 'localhost'];
const uri = process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/?replicaSet=rs0';

/**
 * Database riêng cho mỗi file test, tự xóa khi xong, nên không đụng tới dữ liệu đang có.
 * Từ chối chạy khi địa chỉ không phải máy này, để không bao giờ xóa nhầm database thật.
 */
export function useTestDatabase() {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5_000 });
  const db = client.db(`test_${randomUUID().slice(0, 8)}`);
  // Địa chỉ mongodb+srv chưa có danh sách máy lúc này, nên danh sách rỗng cũng bị coi là không phải máy này.
  const { hosts } = client.options;
  const isLocal = hosts.length > 0 && hosts.every(({ host }) => host && LOCAL_HOSTS.includes(host));

  beforeAll(async () => {
    if (!isLocal)
      throw new Error('Test này chỉ được chạy với MongoDB trên máy, không chạy với database thật.');
    await client.connect();
  });

  afterAll(async () => {
    try {
      if (isLocal) await db.dropDatabase();
    } finally {
      await client.close();
    }
  });

  return { client, db };
}

/** Xóa dữ liệu nhưng giữ index. Chỉ nhận database do `useTestDatabase` tạo ra. */
export async function clearCollections(db: Db): Promise<void> {
  if (!db.databaseName.startsWith('test_')) throw new Error('Chỉ được xóa database dùng để test');
  for (const collection of await db.collections()) await collection.deleteMany({});
}
