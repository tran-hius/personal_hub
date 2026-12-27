import { describe, expect, test } from 'vitest';
import {
  createArticleSchema,
  listArticlesQuerySchema,
  listPublicArticlesQuerySchema,
  loginSchema,
  mediaSignatureSchema,
  purgeArticleSchema,
  reorderTopicsSchema,
  topicInputSchema,
  updateArticleSchema,
  updateSettingsSchema,
  versionSchema,
} from '../../src/index.ts';
import { ID, OTHER_ID, reference } from './fixtures.ts';

const accepts = (schema: { safeParse(value: unknown): { success: boolean } }, value: unknown) =>
  schema.safeParse(value).success;

describe('sửa bài', () => {
  test('chỉ cần version, trường không gửi thì không tự xuất hiện', () => {
    expect(updateArticleSchema.parse({ version: 3 })).toEqual({ version: 3 });
  });

  test('nháp được để trống tiêu đề, mô tả, nội dung', () => {
    expect(accepts(updateArticleSchema, { version: 1, title: '', excerpt: '', content: '' })).toBe(
      true,
    );
  });

  test.each([
    ['thiếu version', { title: 'A' }],
    ['version không nguyên', { version: 1.5 }],
    ['trường lạ', { version: 1, status: 'published' }],
    ['tiêu đề quá 200 ký tự', { version: 1, title: 'a'.repeat(201) }],
    ['mô tả quá 300 ký tự', { version: 1, excerpt: 'a'.repeat(301) }],
    ['nội dung quá 200.000 ký tự', { version: 1, content: 'a'.repeat(200_001) }],
    ['slug có dấu', { version: 1, slug: 'học-máy' }],
    ['slug viết hoa', { version: 1, slug: 'Hoc-May' }],
    ['slug có gạch ngang ở đầu', { version: 1, slug: '-hoc-may' }],
    ['slug quá 120 ký tự', { version: 1, slug: 'a'.repeat(121) }],
    ['id ảnh sai dạng', { version: 1, coverMediaId: 'abc' }],
    ['toán tử MongoDB thay cho chuỗi', { version: 1, title: { $ne: null } }],
    ['chủ đề trùng', { version: 1, topicIds: [ID, ID] }],
    [
      'quá 10 chủ đề',
      { version: 1, topicIds: Array.from({ length: 11 }, (_, i) => `${ID.slice(0, 22)}${i + 10}`) },
    ],
    ['hai nguồn trùng key', { version: 1, references: [reference, reference] }],
  ])('từ chối: %s', (_name, value) => {
    expect(accepts(updateArticleSchema, value)).toBe(false);
  });

  test('gỡ ảnh bìa bằng null', () => {
    expect(updateArticleSchema.parse({ version: 1, coverMediaId: null })).toEqual({
      version: 1,
      coverMediaId: null,
    });
  });
});

describe('nguồn trích dẫn', () => {
  const withReference = (change: object) => ({
    version: 1,
    references: [{ ...reference, ...change }],
  });

  test.each(['2016', '2016-11', '2016-11-18', null])('nhận ngày xuất bản %s', (publishedDate) => {
    expect(accepts(updateArticleSchema, withReference({ publishedDate }))).toBe(true);
  });

  test.each([
    ['tháng 13', { publishedDate: '2016-13' }],
    ['ngày không có thật', { publishedDate: '2023-02-29' }],
    ['link javascript', { url: 'javascript:alert(1)' }],
    ['link ftp', { url: 'ftp://example.com/a.pdf' }],
    ['thiếu tiêu đề', { title: '' }],
    ['tiêu đề chỉ có khoảng trắng', { title: '   ' }],
    ['key có dấu', { key: 'nguồn' }],
    ['ngày truy cập kèm giờ', { accessedDate: '2026-12-27T00:00:00Z' }],
  ])('từ chối: %s', (_name, change) => {
    expect(accepts(updateArticleSchema, withReference(change))).toBe(false);
  });
});

describe('phân trang', () => {
  test('có giá trị mặc định và đổi chuỗi trên đường dẫn thành số', () => {
    expect(listArticlesQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(listArticlesQuerySchema.parse({ page: '2', pageSize: '100' })).toMatchObject({
      page: 2,
      pageSize: 100,
    });
  });

  test.each([
    { page: '0' },
    { page: '' },
    { page: 'abc' },
    { page: '1.5' },
    { pageSize: '101' },
    { page: ['1', '2'] },
    { la: '1' },
  ])('từ chối %j', (query) => {
    expect(accepts(listArticlesQuerySchema, query)).toBe(false);
  });

  test('danh sách công khai lọc theo slug chủ đề, danh sách quản trị lọc theo id', () => {
    expect(accepts(listPublicArticlesQuerySchema, { topic: 'hoc-may', type: 'project' })).toBe(
      true,
    );
    expect(accepts(listPublicArticlesQuerySchema, { status: 'draft' })).toBe(false);
    expect(accepts(listArticlesQuerySchema, { topicId: ID, status: 'draft' })).toBe(true);
  });
});

test.each([
  ['tạo bài', createArticleSchema, { type: 'project' }, { type: 'video' }],
  ['hành động trên bài', versionSchema, { version: 2 }, {}],
  ['xóa hẳn', purgeArticleSchema, { version: 2, password: 'x' }, { version: 2 }],
  [
    'xóa hẳn với mật khẩu rỗng',
    purgeArticleSchema,
    { version: 2, password: 'x' },
    { version: 2, password: '' },
  ],
  [
    'đăng nhập',
    loginSchema,
    { username: 'hieu', password: 'x' },
    { username: 'hieu', password: { $gt: '' } },
  ],
  ['tên chủ đề', topicInputSchema, { name: 'Học máy' }, { name: '   ' }],
  ['sắp chủ đề', reorderTopicsSchema, { topicIds: [ID, OTHER_ID] }, { topicIds: [ID, ID] }],
  [
    'ảnh',
    mediaSignatureSchema,
    { contentType: 'image/png', bytes: 1000, alt: '' },
    { contentType: 'image/svg+xml', bytes: 1000, alt: '' },
  ],
  [
    'ảnh quá 10 MB',
    mediaSignatureSchema,
    { contentType: 'image/png', bytes: 10_485_760, alt: '' },
    { contentType: 'image/png', bytes: 10_485_761, alt: '' },
  ],
  [
    'thiết lập',
    updateSettingsSchema,
    { version: 1, defaultSort: 'oldest' },
    { version: 1, defaultSort: 'random' },
  ],
  [
    'thiết lập thiếu phiên bản',
    updateSettingsSchema,
    { version: 1, defaultSort: 'oldest' },
    { defaultSort: 'oldest' },
  ],
  ['thiết lập rỗng', updateSettingsSchema, { version: 1, aboutContent: '' }, { version: 1 }],
])('%s: nhận dữ liệu đúng, từ chối dữ liệu sai', (_name, schema, valid, invalid) => {
  expect(accepts(schema, valid)).toBe(true);
  expect(accepts(schema, invalid)).toBe(false);
});

test('tên chủ đề được bỏ khoảng trắng thừa ở hai đầu', () => {
  expect(topicInputSchema.parse({ name: '  Học máy ' })).toEqual({ name: 'Học máy' });
});

test('mật khẩu giữ nguyên khoảng trắng', () => {
  expect(loginSchema.parse({ username: 'hieu', password: ' a b ' }).password).toBe(' a b ');
});
