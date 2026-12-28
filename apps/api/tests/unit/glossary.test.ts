import { dataOf, glossaryTermSchema, snapshotSchema } from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { z } from 'zod';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { createTestApp } from '../support/test-app.ts';

const NO_ID = 'f'.repeat(24);
const RAG = { term: 'RAG', aliases: [], definition: 'Tìm tài liệu trước, rồi mới trả lời.' };
let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;
beforeEach(async () => {
  context = createTestApp();
  admin = await createAdminClient(context);
});
const add = async (input: object) => {
  context.advance(1000);
  const response = await admin.call('post', '/glossary', input).expect(201);
  return dataOf(glossaryTermSchema).parse(response.body).data;
};
const list = async () => {
  const response = await admin.call('get', '/glossary').expect(200);
  return dataOf(z.array(glossaryTermSchema)).parse(response.body).data;
};
const snapshot = async () => {
  const response = await request(context.app).get('/api/public/snapshot').expect(200);
  return dataOf(snapshotSchema).parse(response.body).data;
};

test('thêm, sửa, xóa: danh sách theo chữ, trang công khai được tạo lại mỗi lần', async () => {
  const before = (await snapshot()).contentVersion;
  const rag = await add({ ...RAG, term: '  RAG \n' });
  await add({ term: 'Fine  tuning', aliases: ['tinh chỉnh'], definition: 'Dạy thêm.' });
  expect((await list()).map(({ term }) => term)).toEqual(['Fine tuning', 'RAG']);
  const edited = { ...RAG, aliases: ['Retrieval-Augmented Generation'] };
  await admin.call('put', `/glossary/${rag.id}`, edited).expect(200);
  const { glossary, contentVersion } = await snapshot();
  expect(glossary).toContainEqual(edited);
  expect(contentVersion).toBe(before + 3);
  await admin.call('delete', `/glossary/${rag.id}`).expect(204);
  await admin.call('delete', `/glossary/${rag.id}`).expect(404);
  await admin.call('put', `/glossary/${NO_ID}`, RAG).expect(404);
  expect((await snapshot()).glossary).toHaveLength(1);
});

test('BR-54: hai mục không được trùng chữ hay cách viết', async () => {
  await add({ ...RAG, aliases: ['tìm rồi đáp'] });
  for (const input of [
    { ...RAG, term: 'rag' },
    { ...RAG, term: 'TÌM RỒI ĐÁP' },
    { ...RAG, term: 'Khác', aliases: ['Rag'] },
  ]) {
    const response = await admin.call('post', '/glossary', input).expect(409);
    expect(errorOf(response).code).toBe('TERM_TAKEN');
  }
  // Vẫn phân biệt dấu, và sửa một mục thì không tự trùng với chính nó.
  const other = await add({ ...RAG, term: 'tim roi dap' });
  await admin.call('put', `/glossary/${other.id}`, { ...RAG, term: 'Tim roi dap' }).expect(200);
  await admin.call('put', `/glossary/${other.id}`, RAG).expect(409);
});

test('cách viết lặp lại trong cùng một mục thì chỉ giữ một', async () => {
  const saved = await add({ ...RAG, aliases: ['rag', 'Tìm', 'tìm', 'Đáp'] });
  expect(saved.aliases).toEqual(['Tìm', 'Đáp']);
});

test('trống, quá dài, không có chữ nào, chưa đăng nhập, hoặc đã đủ 200 mục thì từ chối', async () => {
  for (const change of [
    { term: '  ' },
    { term: '++' },
    { term: 'a'.repeat(61) },
    { definition: '' },
    { definition: 'a'.repeat(301) },
    { aliases: Array.from({ length: 9 }, (_, index) => `cách ${index}`) },
  ])
    await admin.call('post', '/glossary', { ...RAG, ...change }).expect(400);
  await request(context.app).get('/api/admin/glossary').expect(401);
  await request(context.app).post('/api/admin/glossary').send(RAG).expect(401);
  const { glossary, transactions } = context.repositories;
  const now = new Date();
  await transactions.run(async () => {
    for (let index = 0; index < 200; index += 1) {
      const id = index.toString(16).padStart(24, '0');
      const term = `chữ ${index}`;
      await glossary.insert({ ...RAG, id, term, createdAt: now, updatedAt: now });
    }
  });
  const response = await admin.call('post', '/glossary', RAG).expect(409);
  expect(errorOf(response).code).toBe('GLOSSARY_FULL');
});
