import {
  articleSummarySchema,
  dataOf,
  pageOf,
  publicArticleSchema,
  publicTopicSchema,
  siteInfoSchema,
  snapshotSchema,
  type SortMode,
} from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { z } from 'zod';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { createTestApp } from '../support/test-app.ts';

const MINUTE = 60_000;
let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;
beforeEach(async () => {
  context = createTestApp();
  admin = await createAdminClient(context);
});
const open = (path: string) => request(context.app).get(`/api/public${path}`);
const list = async (query = '') =>
  pageOf(articleSummarySchema).parse((await open(`/articles${query}`).expect(200)).body);
const titles = async (query = '') => (await list(query)).data.map(({ title }) => title);
const snapshot = async () =>
  dataOf(snapshotSchema).parse((await open('/snapshot').expect(200)).body).data;
/** Mỗi bài cách nhau một phút, để thứ tự theo thời gian là rõ ràng. */
const publish = async (...args: Parameters<AdminClient['published']>) => {
  context.advance(MINUTE);
  return admin.published(...args);
};
const setSort = (defaultSort: SortMode) => admin.settings({ defaultSort });

describe('danh sách', () => {
  test('bài mới đứng đầu, bài ghim đứng trước, đổi kiểu sắp xếp thì đổi theo', async () => {
    const a = await publish('A');
    await publish('B');
    const c = await publish('C');
    expect(await titles()).toEqual(['C', 'B', 'A']);
    await admin.act(a, 'pin');
    expect(await titles()).toEqual(['A', 'C', 'B']);

    await setSort('oldest');
    expect(await titles()).toEqual(['A', 'B', 'C']);
    await setSort('recently_updated');
    context.advance(MINUTE);
    await admin.edit(c, { excerpt: 'mới' });
    expect(await titles()).toEqual(['A', 'C', 'B']);
  });

  test('lọc theo loại và chủ đề, bài có ba chủ đề nằm ở cả ba', async () => {
    const topics = [await admin.topic('Một'), await admin.topic('Hai'), await admin.topic('Ba')];
    await publish('Dự án', { type: 'project', topicIds: topics.map(({ id }) => id) });
    await publish('Bài');
    expect(await titles('?type=project')).toEqual(['Dự án']);
    for (const slug of ['mot', 'hai', 'ba'])
      expect(await titles(`?topic=${slug}`)).toEqual(['Dự án']);
    expect((await list('?topic=khong-co')).meta.total).toBe(0);
    expect(await list('?page=2&pageSize=1')).toMatchObject({
      data: [{ title: 'Dự án' }],
      meta: { total: 2 },
    });
  });
});

test('đọc bài theo slug: đủ trường, không lộ mã hay trạng thái nội bộ', async () => {
  const [topic, cover] = [await admin.topic('AI'), await admin.image()];
  await publish('Bài dài', {
    content: 'chữ '.repeat(500),
    topicIds: [topic.id],
    coverMediaId: cover.id,
  });
  const article = dataOf(publicArticleSchema).parse(
    (await open('/articles/bai-dai').expect(200)).body,
  ).data;
  const { url, alt, width, height } = cover;
  expect(article).toMatchObject({
    title: 'Bài dài',
    readingMinutes: 3,
    cover: { url, alt, width, height },
    topics: [{ slug: 'ai', name: 'AI' }],
    pinned: false,
  });
});

test('nháp, bài đã gỡ và bài trong thùng rác đều là 404, và không có ở đâu cả', async () => {
  const topic = await admin.topic('AI');
  const input = { topicIds: [topic.id] };
  const draft = await admin.edit(await admin.create(), { title: 'Nháp', ...input });
  const removed = await admin.act(await publish('Gỡ', input), 'unpublish');
  const trashed = await publish('Rác', input);
  await admin.trash(trashed);
  for (const { slug } of [draft, removed, trashed]) {
    expect(errorOf(await open(`/articles/${slug}`).expect(404)).code).toBe('NOT_FOUND');
  }
  await open('/articles/Sai_Dang').expect(404);
  expect(await titles()).toEqual([]);
  // Cả tên chủ đề cũng không lộ, vì nó có thể nói trước về bài chưa đăng.
  expect(await snapshot()).toMatchObject({ articleCount: 0, topics: [] });
  expect((await open('/topics').expect(200)).body).toEqual({ data: [] });
});

test('chủ đề và thông tin trang', async () => {
  const [first, second] = [await admin.topic('Một'), await admin.topic('Hai')];
  await admin.call('put', '/topics/order', { topicIds: [second.id, first.id] }).expect(200);
  await admin.topic('Chưa có bài');
  await publish('A', { topicIds: [first.id] });
  await publish('B', { topicIds: [first.id, second.id] });
  const topics = dataOf(z.array(publicTopicSchema)).parse((await open('/topics')).body).data;
  expect(topics.map(({ name, articleCount }) => [name, articleCount])).toEqual([
    ['Hai', 1],
    ['Một', 2],
  ]);

  const input = {
    aboutContent: 'Mình là Hiếu',
    slogan: 'Học bằng cách làm',
    intro: 'Mình đang học AI.',
    defaultSort: 'oldest' as const,
  };
  const saved = await admin.settings(input);
  expect(saved).toMatchObject(input);
  expect((await admin.call('get', '/settings')).body).toEqual({ data: saved });
  const site = dataOf(siteInfoSchema).parse((await open('/site').expect(200)).body).data;
  expect(site).toEqual({
    name: 'HieuTran.in',
    ...input,
    nowLearning: '',
    nowLearningAt: null,
  });
  await admin.call('patch', '/settings', { version: saved.version }).expect(400);
});

test('hai tab cùng lưu trang giới thiệu: lần sau bị báo xung đột, lần trước còn nguyên', async () => {
  const { version } = await admin.settings({ aboutContent: 'bản đầu' });
  await admin.settings({ aboutContent: 'viết lại rất dài' });
  const input = { version, aboutContent: 'bản cũ' };
  const response = await admin.call('patch', '/settings', input).expect(409);
  expect(errorOf(response)).toMatchObject({
    code: 'VERSION_CONFLICT',
    details: { currentVersion: version + 1 },
  });
  expect((await snapshot()).site.aboutContent).toBe('viết lại rất dài');
});

test('snapshot: đủ mọi bài đúng thứ tự, kèm số phiên bản nội dung', async () => {
  await publish('A');
  const b = await publish('B', { content: 'nội dung B' });
  await publish('C');
  await admin.act(b, 'pin');
  const result = await snapshot();
  expect(result.articles.map(({ title }) => title)).toEqual(['B', 'C', 'A']);
  expect(result.articles[0]?.content).toBe('nội dung B');
  expect(result.contentVersion).toBe(4);
});

describe('bản nội dung dùng chung', () => {
  const countReads = () => {
    const { articleQueries } = context.repositories;
    const listPublic = articleQueries.listPublic;
    const reads = { count: 0 };
    articleQueries.listPublic = (...args) => {
      reads.count++;
      return listPublic(...args);
    };
    return reads;
  };

  test('gọi dồn dập chỉ đọc database một lần, có thay đổi mới đọc lại', async () => {
    const article = await publish('A');
    const reads = countReads();
    const paths = ['/snapshot', '/articles', '/articles/a', '/topics', '/site'];
    await Promise.all([...paths, ...paths].map((path) => open(path).expect(200)));
    expect(reads.count).toBe(1);

    await admin.act(article, 'unpublish');
    await open('/articles/a').expect(404);
    expect(reads.count).toBe(2);
  });

  test('đọc database lỗi thì lần sau thử lại, không giữ mãi lỗi cũ', async () => {
    await publish('A');
    const { articleQueries } = context.repositories;
    const listPublic = articleQueries.listPublic;
    articleQueries.listPublic = () => Promise.reject(new Error('mất kết nối'));
    await open('/articles').expect(500);
    articleQueries.listPublic = listPublic;
    expect(await titles()).toEqual(['A']);
  });

  test('chưa có gì mới thì trả 304', async () => {
    await publish('A');
    const { etag } = (await open('/snapshot').expect(200)).headers as { etag: string };
    await open('/snapshot').set('If-None-Match', etag).expect(304);
    await publish('B');
    await open('/snapshot').set('If-None-Match', etag).expect(200);
  });
});
