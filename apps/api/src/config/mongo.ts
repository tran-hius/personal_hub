import { MongoClient, type Db } from 'mongodb';

const SERVER_SELECTION_TIMEOUT_MS = 5_000;
/** Database treo thì bỏ kết nối sau chừng này, để request không đợi mãi. */
const SOCKET_TIMEOUT_MS = 30_000;

export type MongoConnection = { client: MongoClient; db: Db };

/** Kết nối và kiểm tra được ngay, để máy chủ không khởi động khi không có database. */
export async function connectMongo(uri: string): Promise<MongoConnection> {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
    socketTimeoutMS: SOCKET_TIMEOUT_MS,
  });
  await client.connect();
  return { client, db: client.db() };
}
