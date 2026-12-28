import {
  dataOf,
  revisionItemSchema,
  revisionSchema,
  type AdminArticle,
} from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { z } from 'zod';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { CLEANUP_KEY, PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;

beforeEach(async () => {
  context = createTestApp();
  admin = await createAdminClient(context);
});

const history = async (id: string) =>
  dataOf(z.array(revisionItemSchema)).parse(
    (await admin.call('get', `/articles/${id}/revisions`).expect(200)).body,
  ).data;
const open = async (id: string, revisionId: string) =>
  dataOf(revisionSchema).parse(
    (await admin.call('get', `/articles/${id}/revisions/${revisionId}`).expect(200)).body,
  ).data;
const advance = async (milliseconds: number) => {
  context.advance(milliseconds);
  await admin.renewToken();
};

test('lần lưu nào cũng cất bản trước nó, dù vừa lưu xong, và mới nhất đứng đầu', async () => {
  let article = await admin.edit(await admin.create(), { title: 'Một', content: 'bản 1' });
  expect(await history(article.id)).toEqual([]);
  await advance(DAY);
  article = await admin.edit(article, { title: 'Hai', content: 'ba tiếng làm việc' });
  await advance(5 * MINUTE);
  await admin.edit(article, { content: 'lỡ tay' });

  const [latest, oldest, ...rest] = await history(article.id);
  expect([latest?.title, oldest?.title, rest.length]).toEqual(['Hai', 'Một', 0]);
  expect((await open(article.id, latest?.id ?? '')).content).toBe('ba tiếng làm việc');
  expect((await open(article.id, oldest?.id ?? '')).content).toBe('bản 1');
});

test('tự lưu cả buổi: lịch sử trải đều, bản tự bấm lưu và bản trước buổi viết còn nguyên', async () => {
  const autosave = (article: AdminArticle, content: string) =>
    admin.edit(article, { content, isAutosave: true });
  let article = await admin.edit(await admin.create(), { content: 'trước buổi viết' });
  await advance(DAY);
  for (let index = 1; index <= 200; index++) {
    article = await autosave(article, `phút ${index}`);
    await advance(MINUTE);
  }
  article = await admin.edit(article, { content: 'tự bấm lưu' });
  await advance(10_000);
  article = await autosave(article, 'xóa nhầm cả đoạn');
  await autosave(article, 'viết tiếp');

  const items = await history(article.id);
  const texts = await Promise.all(
    items.map(async ({ id }) => (await open(article.id, id)).content),
  );
  expect(texts[0]).toBe('tự bấm lưu');
  expect(texts.at(-1)).toBe('trước buổi viết');
  const minutes = texts.flatMap((text) => Number(/^phút (\d+)$/.exec(text)?.[1] ?? NaN) || []);
  const ordered = [201, ...minutes, 0];
  const gaps = ordered.slice(1).map((minute, index) => (ordered[index] ?? 0) - minute);
  expect(Math.max(...gaps)).toBeLessThanOrEqual(20);
}, 60_000);

test('chỉ đổi chủ đề, hay lưu bị từ chối, thì không thêm bản nào', async () => {
  const topic = await admin.topic('Học máy');
  const article = await admin.edit(await admin.create(), { title: 'A', content: 'a' });
  await advance(DAY);
  const tagged = await admin.edit(article, { topicIds: [topic.id] });
  await admin.save(article, { content: 'phiên bản cũ' }).expect(409);
  expect(await history(tagged.id)).toEqual([]);
});

test('giữ 30 bản: 10 bản mới nhất đủ cả, bản cũ thưa dần nhưng bản đầu tiên vẫn còn', async () => {
  let article = await admin.edit(await admin.create(), { content: 'bản đầu tiên' });
  await advance(30 * DAY);
  for (let index = 1; index <= 60; index++) {
    article = await admin.edit(article, { content: `bản ${index}` });
    await advance(MINUTE);
  }
  const revisions = await history(article.id);
  expect(revisions).toHaveLength(30);
  const contents = await Promise.all(
    revisions.map(async ({ id }) => (await open(article.id, id)).content),
  );
  expect(contents.slice(0, 10)).toEqual(
    Array.from({ length: 10 }, (_, index) => `bản ${59 - index}`),
  );
  expect(contents.at(-1)).toBe('bản đầu tiên');
});

test('không mở được bản của bài khác, hay của bài trong thùng rác', async () => {
  const article = await admin.edit(await admin.create(), { content: 'a' });
  await advance(DAY);
  const edited = await admin.edit(article, { content: 'b' });
  const [revision] = await history(article.id);
  const other = await admin.create();
  await admin.call('get', `/articles/${other.id}/revisions/${revision?.id}`).expect(404);
  await admin.trash(edited);
  const response = await admin.call('get', `/articles/${article.id}/revisions`).expect(409);
  expect(errorOf(response).code).toBe('ARTICLE_IN_TRASH');
});

test('ảnh trong bản cũ không bị dọn, tới khi bài bị xóa hẳn', async () => {
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
  const cleanup = () =>
    request(context.app).post('/api/internal/cleanup').set('X-Cleanup-Key', CLEANUP_KEY);
  const image = await admin.image();
  const withImage = await admin.edit(await admin.create(), { content: `![](${image.url})` });
  await advance(DAY);
  const without = await admin.edit(withImage, { content: 'đã gỡ ảnh' });
  await advance(30 * DAY);
  expect((await cleanup()).body).toMatchObject({ data: { deletedMedia: 0 } });

  // Khôi phục bản cũ là một lần lưu bình thường, và ảnh vẫn dùng được.
  const restored = await admin.edit(without, { content: `![](${image.url})` });
  await advance(DAY);
  const removedAgain = await admin.edit(restored, { content: 'gỡ lần nữa' });
  await admin.purge(await admin.trash(removedAgain), PASSWORD).expect(204);
  expect((await cleanup()).body).toMatchObject({ data: { deletedMedia: 1 } });
});
