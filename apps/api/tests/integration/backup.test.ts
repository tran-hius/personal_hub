import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ObjectId } from 'mongodb';
import { beforeEach, expect, test } from 'vitest';
import type { RawDocument } from '../../src/entities/backup.ts';
import { readBackupFile, writeBackupFile } from '../../src/repositories/backup-file.ts';
import { ensureIndexes, INDEXES } from '../../src/repositories/indexes.ts';
import { MongoBackupStore } from '../../src/repositories/mongo-backup-store.ts';
import { clearCollections, useTestDatabase } from './test-database.ts';

const { client, db } = useTestDatabase();
const store = new MongoBackupStore(client, db);
const articles = db.collection<RawDocument>('articles');
const audits = db.collection<RawDocument>('audit_logs');
const settings = db.collection<{ _id: string; contentVersion: number }>('settings');
const article = (slug: string) => ({
  _id: new ObjectId(),
  slug,
  status: 'published',
  pinnedAt: null,
  version: 1,
});
const purgeOf = ({ _id }: RawDocument) => ({
  _id: new ObjectId(),
  action: 'article_purge',
  result: 'success',
  targetId: String(_id),
  at: new Date(),
});

beforeEach(async () => {
  await clearCollections(db);
  await ensureIndexes(db);
});

test('sao lưu ra file, đổi hết dữ liệu, rồi khôi phục lại đúng như cũ', async () => {
  const [kept, purged, unpublished] = [article('giu'), article('xoa'), article('go')];
  await articles.insertMany([kept, purged, unpublished]);
  await settings.insertOne({ _id: 'site', contentVersion: 5 });
  const folder = await mkdtemp(path.join(tmpdir(), 'sao-luu-'));
  const file = await writeBackupFile(folder, {
    database: db.databaseName,
    createdAt: new Date(),
    data: await store.read(),
  });

  await articles.deleteMany({ slug: { $ne: 'go' } });
  await articles.updateOne({ slug: 'go' }, { $set: { status: 'draft' } });
  await articles.insertOne(article('moi'));
  await settings.updateOne({ _id: 'site' }, { $set: { contentVersion: 9 } });
  const purge = purgeOf(purged);
  await audits.insertOne(purge);

  await store.replace((await readBackupFile(file)).data);
  expect(await articles.find().sort({ slug: 1 }).toArray()).toEqual([
    kept,
    { ...unpublished, status: 'draft', version: 2 },
    { ...purged, status: 'draft', version: 2 },
  ]);
  expect(await settings.findOne({ _id: 'site' })).toMatchObject({ contentVersion: 10 });
  expect(await audits.find().toArray()).toEqual([purge]);
});

test('ý ghi sau lần sao lưu vẫn còn, ý trong file thì trở lại', async () => {
  const ideas = db.collection<{ text: string }>('ideas');
  await settings.insertOne({ _id: 'site', contentVersion: 1 });
  await ideas.insertOne({ text: 'trong file' });
  const data = await store.read();
  await ideas.deleteMany({});
  await ideas.insertOne({ text: 'ghi sau' });
  await store.replace(data);
  const texts = (await ideas.find().toArray()).map(({ text }) => text);
  expect(texts.toSorted()).toEqual(['ghi sau', 'trong file']);
});

test('khôi phục hai lần không nhân đôi nhật ký, index vẫn đủ, không còn collection tạm', async () => {
  await articles.insertOne(article('a'));
  await audits.insertOne(purgeOf(article('b')));
  await settings.insertOne({ _id: 'site', contentVersion: 1 });
  const data = await store.read();
  await store.replace(data);
  await store.replace(data);

  expect(await audits.countDocuments()).toBe(1);
  await expect(articles.insertOne(article('a'))).rejects.toThrow('duplicate key');
  // Mỗi collection luôn có thêm index của `_id`.
  expect(await articles.indexes()).toHaveLength((INDEXES.articles?.length ?? 0) + 1);
  const names = (await db.listCollections().toArray()).map(({ name }) => name);
  expect(names.filter((name) => name.startsWith('khoi_phuc_'))).toEqual([]);
});
