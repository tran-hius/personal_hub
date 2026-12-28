import { adminArticleSchema, dataOf, ideaSchema, MAX_IDEAS } from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, expect, test, vi } from 'vitest';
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
const list = async () =>
  dataOf(z.array(ideaSchema)).parse((await admin.call('get', '/ideas').expect(200)).body).data;
const add = async (text: string) => {
  context.advance(1000);
  const response = await admin.call('post', '/ideas', { text }).expect(201);
  return dataOf(ideaSchema).parse(response.body).data;
};

test('ghi ý, ý mới đứng đầu, xóa được', async () => {
  const first = await add('  Viết về RAG  ');
  await add('So sánh hai model');
  expect(first.text).toBe('Viết về RAG');
  expect((await list()).map(({ text }) => text)).toEqual(['So sánh hai model', 'Viết về RAG']);
  await admin.call('delete', `/ideas/${first.id}`).expect(204);
  await admin.call('delete', `/ideas/${first.id}`).expect(404);
  expect(await list()).toHaveLength(1);
});

test('biến ý thành bài nháp: bài có đủ chữ, ý biến khỏi hộp', async () => {
  const idea = await add('Vì sao cần RAG?\nVí dụ với tài liệu của trường');
  const response = await admin.call('post', `/ideas/${idea.id}/draft`).expect(201);
  const draft = dataOf(adminArticleSchema).parse(response.body).data;
  expect(draft).toMatchObject({
    type: 'post',
    status: 'draft',
    title: 'Vì sao cần RAG?',
    slug: 'vi-sao-can-rag',
    content: 'Vì sao cần RAG?\nVí dụ với tài liệu của trường',
  });
  expect(await admin.get(draft.id)).toEqual(draft);
  expect(await list()).toEqual([]);
  await admin.call('post', `/ideas/${idea.id}/draft`).expect(404);
});

test('tạo bài hỏng thì ý còn nguyên', async () => {
  const idea = await add('Đừng mất');
  vi.spyOn(context.repositories.articles, 'insert').mockRejectedValueOnce(new Error('hỏng'));
  await admin.call('post', `/ideas/${idea.id}/draft`).expect(500);
  expect(await list()).toHaveLength(1);
});

test('ý trống, quá dài, hoặc hộp đã đầy thì từ chối', async () => {
  await admin.call('post', '/ideas', { text: '  ' }).expect(400);
  await admin.call('post', '/ideas', { text: 'a'.repeat(2001) }).expect(400);
  vi.spyOn(context.repositories.ideas, 'count').mockResolvedValue(MAX_IDEAS);
  const response = await admin.call('post', '/ideas', { text: 'thêm' }).expect(409);
  expect(errorOf(response).code).toBe('IDEA_LIMIT_REACHED');
});

test('chưa đăng nhập thì không đọc, không ghi được', async () => {
  await request(context.app).get('/api/admin/ideas').expect(401);
  await request(context.app).post('/api/admin/ideas').send({ text: 'lạ' }).expect(401);
  await request(context.app).delete(`/api/admin/ideas/${NO_ID}`).expect(401);
});
