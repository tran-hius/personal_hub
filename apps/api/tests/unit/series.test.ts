import {
  adminSeriesSchema,
  dataOf,
  snapshotSchema,
  type AdminSeries,
  type UpdateSeriesInput,
} from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { z } from 'zod';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { createTestApp, PASSWORD, USERNAME } from '../support/test-app.ts';

const NO_ID = 'f'.repeat(24);
const TWO_DAYS = 48 * 60 * 60_000;
let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;
beforeEach(async () => {
  context = createTestApp();
  admin = await createAdminClient(context);
});

const list = async () => {
  const response = await admin.call('get', '/series').expect(200);
  return dataOf(z.array(adminSeriesSchema)).parse(response.body).data;
};
const update = ({ id, version }: AdminSeries, input: Omit<UpdateSeriesInput, 'version'>) =>
  admin.call('patch', `/series/${id}`, { version, ...input });
const publicSeries = async () => {
  const response = await request(context.app).get('/api/public/snapshot').expect(200);
  return dataOf(snapshotSchema).parse(response.body).data.series;
};
const idsOf = (items: { id: string }[]) => items.map(({ id }) => id);

test('AC-38: chuỗi giữ đúng thứ tự, trang công khai chỉ thấy bài đã đăng', async () => {
  const [a, b, c] = [
    await admin.published('Một'),
    await admin.published('Hai'),
    await admin.published('Ba'),
  ];
  const draft = await admin.create();
  const series = await admin.series('Học máy từ đầu', {
    description: 'Đọc lần lượt',
    articleIds: idsOf([c, draft, a, b]),
  });
  expect(series).toMatchObject({ slug: 'hoc-may-tu-dau', version: 2 });
  expect(idsOf(series.articles)).toEqual(idsOf([c, draft, a, b]));
  expect(await publicSeries()).toEqual([
    {
      slug: 'hoc-may-tu-dau',
      name: 'Học máy từ đầu',
      description: 'Đọc lần lượt',
      articles: ['ba', 'mot', 'hai'],
    },
  ]);

  await update(series, { articleIds: idsOf([a, b]) }).expect(200);
  expect((await publicSeries())[0]?.articles).toEqual(['mot', 'hai']);
});

test('chuỗi chưa có bài đăng thì không công khai', async () => {
  await admin.series('Trống');
  context.advance(1);
  await admin.series('Sắp có', { articleIds: [(await admin.create()).id] });
  expect(await publicSeries()).toEqual([]);
  expect((await list()).map(({ name }) => name)).toEqual(['Sắp có', 'Trống']);
});

test('tên không trùng, slug tự khác nhau, đổi tên giữ slug', async () => {
  const first = await admin.series('Học máy');
  expect(errorOf(await admin.call('post', '/series', { name: 'HỌC MÁY' }).expect(409)).code).toBe(
    'SERIES_NAME_TAKEN',
  );
  expect((await admin.series('Hoc may')).slug).toBe('hoc-may-2');
  expect((await admin.series('???')).slug).toBe('series');
  const renamed = await update(first, { name: 'Tên khác' }).expect(200);
  expect(renamed.body).toMatchObject({ data: { name: 'Tên khác', slug: 'hoc-may' } });
});

test('một bài chỉ thuộc một chuỗi, và phải là bài đang dùng', async () => {
  const [article, trashed] = [await admin.published('Bài'), await admin.published('Rác')];
  await admin.trash(trashed);
  await admin.series('Một', { articleIds: [article.id] });
  const other = await admin.series('Hai');
  for (const id of [article.id, trashed.id, NO_ID])
    expect(errorOf(await update(other, { articleIds: [id] }).expect(400)).details).toEqual([
      { field: 'articleIds', issue: 'INVALID_VALUE' },
    ]);
});

test('sửa bằng bản cũ bị từ chối', async () => {
  const series = await admin.series('Chuỗi');
  await update(series, { description: 'mới' }).expect(200);
  const conflict = errorOf(await update(series, { description: 'cũ' }).expect(409));
  expect(conflict).toMatchObject({
    code: 'VERSION_CONFLICT',
    details: { currentVersion: series.version + 1 },
  });
  await admin.call('patch', `/series/${NO_ID}`, { version: 1 }).expect(404);
});

test('bài vào thùng rác rồi khôi phục thì về đúng chỗ, xóa hẳn thì rời chuỗi', async () => {
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
  const [a, b, c] = [
    await admin.published('A'),
    await admin.published('B'),
    await admin.published('C'),
  ];
  await admin.series('Chuỗi', { articleIds: idsOf([a, b, c]) });
  const trashed = await admin.trash(b);
  expect((await publicSeries())[0]?.articles).toEqual(['a', 'c']);

  const [series] = await list();
  expect(series?.articles[1]).toMatchObject({ id: b.id, inTrash: true });
  if (!series) throw new Error('thiếu chuỗi');
  await update(series, { articleIds: idsOf([c, b, a]) }).expect(200);
  await admin.restore(trashed).expect(200);
  const restored = (await list())[0]?.articles.map(({ title, inTrash }) => [title, inTrash]);
  expect(restored).toEqual([
    ['C', false],
    ['B', false],
    ['A', false],
  ]);

  const again = await admin.trash(await admin.get(b.id));
  await admin.purge(again, PASSWORD).expect(204);
  expect(idsOf((await list())[0]?.articles ?? [])).toEqual(idsOf([c, a]));
});

test('bài quá hạn trong thùng rác biến mất khỏi chuỗi trước cả khi được dọn', async () => {
  const [a, b] = [await admin.published('A'), await admin.published('B')];
  await admin.series('Chuỗi', { articleIds: idsOf([a, b]) });
  await admin.trash(a);
  context.advance(TWO_DAYS);
  await admin.renewToken();
  expect(idsOf((await list())[0]?.articles ?? [])).toEqual([b.id]);
  await context.services.cleanup.run();
  expect((await list())[0]).toMatchObject({ version: 3 });
});

test('chỉ tạo lại trang công khai khi người đọc thấy khác đi', async () => {
  const version = async () => (await context.repositories.settings.find()).contentVersion;
  const before = await version();
  const series = await admin.call('post', '/series', { name: 'Trống' }).expect(201);
  const created = dataOf(adminSeriesSchema).parse(series.body).data;
  const same = await update(created, { name: 'Trống', articleIds: [] }).expect(200);
  expect(same.body).toEqual(series.body);
  expect(await version()).toBe(before);
  await update(created, { description: 'mới' }).expect(200);
  expect(await version()).toBe(before + 1);
});

test('xóa chuỗi thì bài vẫn còn, có ghi nhật ký', async () => {
  const article = await admin.published('Bài');
  const series = await admin.series('Chuỗi', { articleIds: [article.id] });
  await admin.call('delete', `/series/${series.id}`).expect(204);
  await admin.call('delete', `/series/${series.id}`).expect(404);
  expect(await admin.get(article.id)).toEqual(article);
  expect(context.repositories.auditLogs.entries.at(-1)).toMatchObject({
    action: 'series_delete',
    target: { id: series.id, title: 'Chuỗi' },
  });
});
