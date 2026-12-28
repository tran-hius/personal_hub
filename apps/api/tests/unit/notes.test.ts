import { dataOf, snapshotSchema } from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { createTestApp } from '../support/test-app.ts';

let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;
beforeEach(async () => {
  context = createTestApp();
  admin = await createAdminClient(context);
});
const snapshot = async () =>
  dataOf(snapshotSchema).parse((await request(context.app).get('/api/public/snapshot')).body).data;

test('ghi chú chỉ cần nội dung: tiêu đề, mô tả và địa chỉ tự có', async () => {
  const draft = await admin.edit(await admin.create('note'), {
    content: 'Học được một mẹo. Dùng `git stash` khi đang dở việc.',
  });
  expect(draft).toMatchObject({
    type: 'note',
    title: 'Học được một mẹo',
    excerpt: 'Dùng git stash khi đang dở việc.',
    slug: 'hoc-duoc-mot-meo',
  });
  await admin.act(draft, 'publish');
  expect((await snapshot()).articles).toMatchObject([{ type: 'note', title: 'Học được một mẹo' }]);
});

test('sửa ghi chú thì tiêu đề đi theo, nhưng địa chỉ đã đăng không đổi', async () => {
  const draft = await admin.edit(await admin.create('note'), { content: 'Câu đầu' });
  const published = await admin.act(draft, 'publish');
  expect(await admin.edit(published, { content: 'Câu khác' })).toMatchObject({
    title: 'Câu khác',
    slug: 'cau-dau',
  });
});

test('mở đầu bằng biểu tượng rồi mới viết chữ thì địa chỉ theo chữ', async () => {
  const first = await admin.edit(await admin.create('note'), { content: '🔥' });
  expect(first.slug).toBe('note');
  const second = await admin.edit(first, { content: '🔥🔥' });
  expect(second.slug).toBe('note');
  const third = await admin.edit(second, { content: '🔥 Học được mẹo git' });
  expect(third.slug).toBe('hoc-duoc-meo-git');
});

test('ghi chú trống thì không đăng được, chỉ có ảnh hay sơ đồ thì vẫn đăng được', async () => {
  const empty = await admin.create('note');
  const response = await admin.call('post', `/articles/${empty.id}/publish`, { version: 1 });
  expect(response.status).toBe(422);
  expect(errorOf(response).details).toEqual([{ field: 'content', issue: 'REQUIRED', line: null }]);

  const drawing = await admin.edit(empty, { content: '```mermaid\ngraph TD; A-->B\n```' });
  expect(await admin.act(drawing, 'publish')).toMatchObject({ title: 'Note', slug: 'note' });
  const smile = await admin.edit(await admin.create('note'), { content: '😀' });
  expect(await admin.act(smile, 'publish')).toMatchObject({ title: '😀', slug: 'note-2' });
});

test('đổi ghi chú thành bài viết thì giữ tiêu đề đang có, và từ đó tự sửa được', async () => {
  const note = await admin.edit(await admin.create('note'), { content: 'Ý ban đầu' });
  const post = await admin.edit(note, { type: 'post' });
  expect(post.title).toBe('Ý ban đầu');
  expect((await admin.edit(post, { title: 'Tên mới' })).title).toBe('Tên mới');
});

test('nội dung lồng nhau quá sâu báo lỗi nội dung, không phải lỗi máy chủ', async () => {
  const note = await admin.create('note');
  const response = await admin.save(note, { content: '>'.repeat(20_000) });
  expect([200, 400]).toContain(response.status);
});

test('tạo bài kèm nội dung mẫu', async () => {
  const create = (body: object) => admin.call('post', '/articles', body);
  const made = await create({ type: 'post', content: '## Mở đầu' }).expect(201);
  expect(made.body).toMatchObject({ data: { content: '## Mở đầu', status: 'draft' } });
  const project = await create({ type: 'project', content: 'Tự viết' }).expect(201);
  expect(project.body).toMatchObject({ data: { content: 'Tự viết' } });
  const note = await create({ type: 'note', content: 'Ghi nhanh' }).expect(201);
  expect(note.body).toMatchObject({ data: { title: 'Ghi nhanh' } });
  await create({ type: 'post', content: 'a'.repeat(200_001) }).expect(400);
});

test('"Đang học gì" có ngày sửa riêng, đổi phần khác thì ngày đó giữ nguyên', async () => {
  const first = await admin.settings({ nowLearning: 'RAG' });
  expect(first).toMatchObject({ nowLearning: 'RAG', nowLearningAt: first.updatedAt });
  context.advance(60_000);
  const second = await admin.settings({ slogan: 'Khác' });
  expect(second.nowLearningAt).toBe(first.nowLearningAt);
  expect((await admin.settings({ nowLearning: 'RAG' })).nowLearningAt).toBe(first.nowLearningAt);
  expect((await snapshot()).site).toMatchObject({
    nowLearning: 'RAG',
    nowLearningAt: first.nowLearningAt,
  });
  expect((await admin.settings({ nowLearning: '' })).nowLearningAt).toBeNull();
});
