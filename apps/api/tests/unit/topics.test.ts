import { adminTopicSchema, dataOf, type AdminTopic } from '@personal-hub/shared';
import { beforeEach, expect, test } from 'vitest';
import { z } from 'zod';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { createTestApp } from '../support/test-app.ts';

const NO_ID = 'f'.repeat(24);
let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;
beforeEach(async () => {
  context = createTestApp();
  admin = await createAdminClient(context);
});
const topicsOf = (body: unknown) => dataOf(z.array(adminTopicSchema)).parse(body).data;
const list = async () => topicsOf((await admin.call('get', '/topics').expect(200)).body);
const names = async () => (await list()).map(({ name }) => name);
const reorder = (topics: Pick<AdminTopic, 'id'>[]) =>
  admin.call('put', '/topics/order', { topicIds: topics.map(({ id }) => id) });

test('tạo nối vào cuối, slug tự có và không trùng', async () => {
  const [a, b, c] = [
    await admin.topic('Học máy'),
    await admin.topic('Hoc may'),
    await admin.topic('???'),
  ];
  expect([a, b, c].map(({ slug, position }) => [slug, position])).toEqual([
    ['hoc-may', 0],
    ['hoc-may-2', 1],
    ['topic', 2],
  ]);
  expect(await names()).toEqual(['Học máy', 'Hoc may', '???']);
});

test('đổi tên giữ nguyên slug, và được đổi chữ hoa chữ thường của chính nó', async () => {
  const topic = await admin.topic('Học máy');
  await admin.topic('AI');
  const rename = (name: string) => admin.call('patch', `/topics/${topic.id}`, { name });
  expect((await rename('HỌC MÁY').expect(200)).body).toMatchObject({
    data: { name: 'HỌC MÁY', slug: 'hoc-may' },
  });
  expect(errorOf(await rename('ai').expect(409)).code).toBe('TOPIC_NAME_TAKEN');
  expect(errorOf(await admin.call('post', '/topics', { name: 'Ai' })).code).toBe(
    'TOPIC_NAME_TAKEN',
  );
  expect(await names()).toEqual(['HỌC MÁY', 'AI']);
});

test('sắp thứ tự cần đúng và đủ mọi chủ đề', async () => {
  const [a, b, c] = [await admin.topic('A'), await admin.topic('B'), await admin.topic('C')];
  const ordered = topicsOf((await reorder([c, a, b]).expect(200)).body);
  expect(ordered.map(({ name, position }) => [name, position])).toEqual([
    ['C', 0],
    ['A', 1],
    ['B', 2],
  ]);
  for (const wrong of [
    [a, b],
    [a, b, { id: NO_ID }],
    [a, b, c, { id: NO_ID }],
  ])
    expect(errorOf(await reorder(wrong).expect(409)).code).toBe('TOPIC_LIST_CHANGED');
  await reorder([a, a, b]).expect(400);
  expect(await names()).toEqual(['C', 'A', 'B']);
});

test('xóa chủ đề đang có hai bài: đếm đúng trước khi xóa, bài vẫn còn', async () => {
  const [topic, kept] = [await admin.topic('Xóa'), await admin.topic('Giữ')];
  const topicIds = [topic.id, kept.id];
  const draft = await admin.edit(await admin.create(), { topicIds });
  const published = await admin.published('Bài', { topicIds });
  expect((await list()).map(({ articleCount }) => articleCount)).toEqual([2, 2]);

  context.advance(60_000);
  await admin.call('delete', `/topics/${topic.id}`).expect(204);
  for (const before of [draft, published]) {
    // Chỉ mất chủ đề: phiên bản và ngày cập nhật giữ nguyên, nên trang đang mở vẫn lưu được.
    expect(await admin.get(before.id)).toEqual({
      ...before,
      topics: [{ id: kept.id, name: 'Giữ' }],
    });
    expect((await context.repositories.articles.find(before.id))?.topicIds).toEqual([kept.id]);
  }
  expect(await names()).toEqual(['Giữ']);
  await admin.call('delete', `/topics/${topic.id}`).expect(404);
  expect(context.repositories.auditLogs.entries.at(-1)).toMatchObject({
    action: 'topic_delete',
    target: { id: topic.id, title: 'Xóa' },
  });
});

test('số bài tính cả thùng rác, nhưng không tính bài đã quá 48 giờ', async () => {
  const topic = await admin.topic('A');
  await admin.trash(await admin.edit(await admin.create(), { topicIds: [topic.id] }));
  expect((await list())[0]?.articleCount).toBe(1);
  context.advance(48 * 60 * 60_000);
  await admin.renewToken();
  expect((await list())[0]?.articleCount).toBe(0);
});

test('từ chối tên trống, quá dài, và chủ đề không có', async () => {
  for (const name of ['   ', 'a'.repeat(61)])
    await admin.call('post', '/topics', { name }).expect(400);
  await admin.call('patch', `/topics/${NO_ID}`, { name: 'A' }).expect(404);
});
