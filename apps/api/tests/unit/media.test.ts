import { cleanupResultSchema, dataOf, type AdminArticle } from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { CLEANUP_KEY, createTestApp, PASSWORD, USERNAME } from '../support/test-app.ts';

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;
beforeEach(async () => {
  context = createTestApp();
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
  admin = await createAdminClient(context);
});
const advance = async (milliseconds: number) => {
  context.advance(milliseconds);
  await admin.renewToken();
};
/** Coi như trang công khai đang đúng phiên bản, để việc dọn không yêu cầu tạo lại trang. */
const cleanup = async () => {
  context.publisher.version = (await context.repositories.settings.find()).contentVersion;
  const response = await request(context.app)
    .post('/api/internal/cleanup')
    .set('X-Cleanup-Key', CLEANUP_KEY)
    .expect(200);
  return dataOf(cleanupResultSchema).parse(response.body).data;
};
const storedIds = () =>
  [...context.storage.images.keys()].map((key) => key.replace('personal-hub/', ''));
const confirm = (id: string) => admin.call('post', `/media/${id}/confirm`);
const showing = (...images: { url: string }[]) =>
  images.map(({ url }) => `![x](${url})`).join('\n\n');
const purge = async (article: AdminArticle) =>
  admin.purge(await admin.trash(article), PASSWORD).expect(204);

describe('tải ảnh', () => {
  test('cấp chữ ký, xác nhận, rồi dùng trong bài đăng', async () => {
    const image = await admin.image();
    expect(image).toMatchObject({ alt: 'mô tả ảnh', width: 800, height: 600 });
    expect((await confirm(image.id).expect(200)).body).toEqual({ data: image });
    const article = await admin.published('A', { content: showing(image) });
    expect(article.status).toBe('published');
  });

  test('chưa tải xong, hoặc không có ảnh này', async () => {
    const { mediaId } = await admin.ticket();
    expect(errorOf(await confirm(mediaId).expect(409)).code).toBe('MEDIA_NOT_READY');
    const content = showing({ url: context.storage.urlOf(mediaId) });
    const response = await admin.save(await admin.create(), { content }).expect(409);
    expect(errorOf(response).code).toBe('MEDIA_NOT_READY');
    await confirm('f'.repeat(24)).expect(404);
  });

  test('file thật quá lớn hoặc sai loại thì không nhận, dù trình duyệt khai khác', async () => {
    const { mediaId } = await admin.ticket();
    context.storage.upload(mediaId, { bytes: 11 * 1024 * 1024, format: 'svg' });
    expect(errorOf(await confirm(mediaId).expect(400)).details).toEqual([
      { field: 'file', issue: 'TOO_LARGE' },
      { field: 'file', issue: 'INVALID_FORMAT' },
    ]);
  });

  test('từ chối loại file và dung lượng ngoài quy định', async () => {
    for (const change of [{ contentType: 'image/svg+xml' }, { bytes: 11 * 1024 * 1024 }]) {
      const input = { contentType: 'image/png', bytes: 1, alt: '', ...change };
      await admin.call('post', '/media/signature', input).expect(400);
    }
  });

  test('nơi lưu ảnh không phản hồi: báo 502, thử lại sau vẫn được', async () => {
    const { mediaId } = await admin.ticket();
    context.storage.upload(mediaId);
    context.storage.isDown = true;
    expect(errorOf(await confirm(mediaId).expect(502)).code).toBe('UPSTREAM_FAILED');
    context.storage.isDown = false;
    await confirm(mediaId).expect(200);
  });
});

describe('dọn tự động', () => {
  test('cần đúng khóa riêng, access token không thay được', async () => {
    const call = (headers: Record<string, string>) =>
      request(context.app).post('/api/internal/cleanup').set(headers).expect(401);
    await call({});
    await call({ 'X-Cleanup-Key': 'sai' });
    await call({ Authorization: `Bearer ${await context.services.accessTokens.issue()}` });
  });

  test('chưa cấu hình khóa thì không ai gọi được', async () => {
    const { app } = createTestApp({ cleanupKey: null });
    for (const headers of [{}, { 'X-Cleanup-Key': '' }, { 'X-Cleanup-Key': 'null' }])
      await request(app).post('/api/internal/cleanup').set(headers).expect(401);
  });

  test('bài vừa khôi phục hay vừa xóa lại, ảnh vừa dùng lại sau khi lập danh sách dọn: không xóa', async () => {
    const image = await admin.image();
    const article = await admin.edit(await admin.create(), { content: showing(image) });
    const { articleQueries, media, articles } = context.repositories;
    const [saved] = await media.findMany([image.id]);
    if (!saved) throw new Error('phải có ảnh');
    const trashedAgain = await admin.trash(await admin.create());
    articleQueries.listExpiredIds = () => Promise.resolve([article.id, trashedAgain.id]);
    media.listDeleting = () => Promise.resolve([saved]);

    expect(await cleanup()).toMatchObject({ purgedArticles: 0, deletedMedia: 0 });
    for (const { id } of [article, trashedAgain]) expect(await articles.find(id)).not.toBeNull();
    expect(storedIds()).toEqual([image.id]);
  });

  test('chỉ xóa bài quá hạn, có nhật ký, chạy hai lần cho cùng kết quả', async () => {
    const expired = await admin.trash(await admin.published('Quá hạn'));
    await advance(47 * HOUR);
    const recent = await admin.trash(await admin.create());
    const [draft, published] = [await admin.create(), await admin.published('Đang đăng')];
    await advance(HOUR);

    expect(await cleanup()).toEqual({
      purgedArticles: 1,
      deletedMedia: 0,
      buildRequested: false,
    });
    expect(await cleanup()).toMatchObject({ purgedArticles: 0 });
    const { articles, auditLogs } = context.repositories;
    expect(await articles.find(expired.id)).toBeNull();
    for (const { id } of [recent, draft, published]) expect(await articles.find(id)).not.toBeNull();
    const purges = auditLogs.entries.filter(({ action }) => action === 'article_purge');
    expect(purges).toMatchObject([{ actor: 'system', target: { title: 'Quá hạn' } }]);
  });

  test('xóa hẳn bài: chỉ ảnh riêng của bài đó mất', async () => {
    const [own, cover, shared, inTrash, about] = [
      await admin.image(),
      await admin.image(),
      await admin.image(),
      await admin.image(),
      await admin.image(),
    ];
    const article = await admin.published('A', {
      content: showing(own, shared, inTrash, about),
      coverMediaId: cover.id,
    });
    await admin.edit(await admin.create(), { content: showing(shared) });
    await admin.trash(await admin.edit(await admin.create(), { coverMediaId: inTrash.id }));
    await admin.settings({ aboutContent: showing(about) });

    await purge(article);
    // Ảnh đang chờ xóa không gắn lại vào bài khác được.
    const reuse = await admin.save(await admin.create(), { content: showing(own) }).expect(409);
    expect(errorOf(reuse).code).toBe('MEDIA_NOT_READY');

    expect(await cleanup()).toMatchObject({ deletedMedia: 2 });
    expect(storedIds().sort()).toEqual([shared.id, inTrash.id, about.id].sort());
  });

  test('ảnh được nhắc tới theo cách nào cũng không bị dọn, kể cả khi lưu lúc chưa cấu hình nơi lưu ảnh', async () => {
    const images = await Promise.all(Array.from({ length: 6 }, () => admin.image()));
    const [linked, insecure, inReference, about, unconfigured, unused] = images.map(
      ({ url }) => url,
    );
    await admin.published('Link', { content: `[xem ảnh gốc](${linked})` });
    const reference = {
      key: 'a',
      type: 'web' as const,
      title: 'Nguồn',
      authors: null,
      url: inReference ?? null,
      publisher: null,
      publishedDate: null,
      accessedDate: null,
      note: null,
    };
    await admin.edit(await admin.create(), {
      content: `![x](${insecure?.replace('https', 'http').replace('.png', '.PNG')})`,
      references: [reference],
    });
    context.storage.mediaIdOf = () => null; // Như khi thiếu CLOUDINARY_URL.
    await admin.edit(await admin.create(), { content: `![x](${unconfigured})` });
    await admin.settings({ aboutContent: `![x](${about})` });

    await advance(30 * DAY);
    expect(await cleanup()).toMatchObject({ deletedMedia: 1 });
    expect(storedIds()).toHaveLength(5);
    expect(storedIds().some((id) => unused?.includes(id))).toBe(false);
  });

  test('ảnh vừa được xác nhận ngay lúc đang dọn thì không bị xóa', async () => {
    const { mediaId } = await admin.ticket();
    context.storage.upload(mediaId);
    await advance(2 * DAY);
    const { articleQueries } = context.repositories;
    const listExpiredIds = articleQueries.listExpiredIds;
    articleQueries.listExpiredIds = async (...args) => {
      await confirm(mediaId).expect(200);
      return listExpiredIds(...args);
    };
    expect(await cleanup()).toMatchObject({ deletedMedia: 0 });
    expect(storedIds()).toEqual([mediaId]);
  });

  test('một phần việc dọn bị lỗi thì các phần khác vẫn chạy', async () => {
    const { media } = context.repositories;
    media.listStaleIds = () => Promise.reject(new Error('lỗi'));
    await purge(await admin.published('A', { content: showing(await admin.image()) }));
    const result = await context.services.cleanup.run();
    expect(result).toMatchObject({ deletedMedia: 1, buildRequested: true });
  });

  test('nơi lưu ảnh lỗi thì lần dọn sau thử lại', async () => {
    const image = await admin.image();
    await purge(await admin.published('A', { content: showing(image) }));
    context.storage.isDown = true;
    expect(await cleanup()).toMatchObject({ deletedMedia: 0 });
    context.storage.isDown = false;
    expect(await cleanup()).toMatchObject({ deletedMedia: 1 });
    expect(storedIds()).toEqual([]);
  });

  test('ảnh tải dở bị dọn sau 24 giờ, ảnh không nơi nào dùng sau 7 ngày kể từ lần dùng cuối', async () => {
    const abandoned = await admin.ticket();
    context.storage.upload(abandoned.mediaId);
    const [used, removed] = [await admin.image(), await admin.image()];
    const article = await admin.edit(await admin.create(), {
      content: showing(used),
      coverMediaId: removed.id,
    });
    await advance(DAY + HOUR);
    expect(await cleanup()).toMatchObject({ deletedMedia: 1 });

    await advance(30 * DAY);
    expect(await cleanup()).toMatchObject({ deletedMedia: 0 });
    // Chỉ đổi ảnh bìa thì không có bản cũ nào giữ ảnh lại.
    await admin.edit(article, { coverMediaId: null });
    await advance(7 * DAY - HOUR);
    expect(await cleanup()).toMatchObject({ deletedMedia: 0 });
    await advance(2 * HOUR);
    expect(await cleanup()).toMatchObject({ deletedMedia: 1 });
    expect(storedIds()).toEqual([used.id]);
  });
});
