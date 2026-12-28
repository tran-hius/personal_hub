import { articleListItemSchema, pageOf } from '@personal-hub/shared';
import { beforeEach, expect, test } from 'vitest';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { createTestApp } from '../support/test-app.ts';

let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;
beforeEach(async () => {
  context = createTestApp();
  admin = await createAdminClient(context);
});

test('đánh dấu sẵn sàng rồi bỏ, sửa bài thì dấu còn, và trang công khai không phải tạo lại', async () => {
  const draft = await admin.edit(await admin.create(), {
    title: 'A',
    excerpt: 'b',
    content: 'c',
  });
  expect(draft.isReady).toBe(false);
  const ready = await admin.act(draft, 'mark-ready');
  expect(ready).toMatchObject({ isReady: true, version: draft.version + 1 });
  const edited = await admin.edit(ready, { content: 'c d' });
  expect(edited.isReady).toBe(true);
  const response = await admin.call('get', '/articles');
  expect(pageOf(articleListItemSchema).parse(response.body).data[0]?.isReady).toBe(true);
  expect((await admin.act(edited, 'unmark-ready')).isReady).toBe(false);
  expect((await context.repositories.settings.find()).contentVersion).toBe(0);
});

test('đánh dấu hai lần không làm tăng phiên bản', async () => {
  const ready = await admin.act(await admin.create(), 'mark-ready');
  expect((await admin.act(ready, 'mark-ready')).version).toBe(ready.version);
});

test('đăng hoặc gỡ thì dấu mất, bài đang đăng thì không đánh dấu được', async () => {
  const draft = await admin.edit(await admin.create(), { title: 'A', excerpt: 'b', content: 'c' });
  const published = await admin.act(await admin.act(draft, 'mark-ready'), 'publish');
  expect(published.isReady).toBe(false);
  const { id, version } = published;
  const response = await admin.call('post', `/articles/${id}/mark-ready`, { version }).expect(409);
  expect(errorOf(response).code).toBe('ARTICLE_ALREADY_PUBLISHED');
  expect((await admin.act(published, 'unpublish')).isReady).toBe(false);
});
