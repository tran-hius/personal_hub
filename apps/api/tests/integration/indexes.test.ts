import { beforeAll, expect, test } from 'vitest';
import { INDEXES, ensureIndexes } from '../../src/repositories/indexes.ts';
import { useTestDatabase } from './test-database.ts';

const { db } = useTestDatabase();
const DUPLICATE_KEY = { code: 11000 };

beforeAll(async () => {
  await ensureIndexes(db);
});

/** Chép từ mục 4 của docs/DATABASE_DESIGN.md, cố ý không dùng lại hằng INDEXES để bắt được khi hai bên lệch nhau. */
const DESIGN = {
  articles: [
    'slug unique',
    'status,deletedAt,type,publishedAt',
    'topicIds',
    'mediaIds',
    'purgeAt partial',
  ],
  topics: ['name unique', 'slug unique'],
  series: ['name unique', 'slug unique'],
  media: ['publicId unique', 'state,createdAt'],
  refresh_tokens: ['tokenHash unique', 'familyId', 'expiresAt ttl=0'],
  auth_attempts: ['expiresAt ttl=0'],
  known_devices: ['tokenHash unique', 'expiresAt ttl=0'],
  audit_logs: ['at ttl=31536000'],
  security_alerts: ['firstAt ttl=7776000', 'kind,firstAt'],
  security_counts: ['hour unique ttl=604800'],
  article_revisions: ['articleId,createdAt', 'mediaIds'],
  article_views: ['articleId,day unique', 'day'],
  referrer_views: ['host,day unique', 'day ttl=31536000'],
};

test('database có đúng các index trong bản thiết kế', async () => {
  const actual: Record<string, string[]> = {};
  for (const collection of Object.keys(DESIGN)) {
    const indexes = await db.collection(collection).indexes();
    actual[collection] = indexes
      .filter(({ name }) => name !== '_id_')
      .map(({ key, unique, partialFilterExpression, expireAfterSeconds }) =>
        [
          Object.keys(key).join(','),
          unique && 'unique',
          partialFilterExpression && 'partial',
          expireAfterSeconds !== undefined && `ttl=${expireAfterSeconds}`,
        ]
          .filter(Boolean)
          .join(' '),
      );
  }
  expect(actual).toEqual(DESIGN);
});

test('tìm bài quá hạn dùng index, không quét cả collection', async () => {
  const plan = await db
    .collection('articles')
    .find({ purgeAt: { $lte: new Date() } })
    .explain('queryPlanner');
  expect(JSON.stringify(plan)).toContain('IXSCAN');
  expect(JSON.stringify(plan)).not.toContain('COLLSCAN');
});

test('chạy lại không lỗi và không tạo thêm index', async () => {
  await ensureIndexes(db);
  for (const [collection, indexes] of Object.entries(INDEXES)) {
    const existing = await db.collection(collection).indexes();
    expect(existing, collection).toHaveLength(indexes.length + 1); // thêm index _id có sẵn
  }
});

test('slug không trùng, kể cả với bài trong thùng rác', async () => {
  const articles = db.collection('articles');
  await articles.insertOne({ slug: 'a', deletedAt: new Date(), purgeAt: new Date() });
  await expect(articles.insertOne({ slug: 'a' })).rejects.toMatchObject(DUPLICATE_KEY);
});

test('tên chủ đề: khác hoa thường là trùng, khác dấu là hai chủ đề', async () => {
  const topics = db.collection('topics');
  await topics.insertOne({ name: 'Học máy', slug: 'hoc-may' });
  await expect(topics.insertOne({ name: 'HỌC MÁY', slug: 'hoc-may-2' })).rejects.toMatchObject(
    DUPLICATE_KEY,
  );
  await expect(topics.insertOne({ name: 'Hóc máy', slug: 'hoc-may-3' })).resolves.toBeDefined();
});
