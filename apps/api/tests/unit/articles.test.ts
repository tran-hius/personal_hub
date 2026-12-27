import {
  articleListItemSchema,
  errorResponseSchema,
  pageOf,
  type AdminArticle,
} from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { createTestApp } from '../support/test-app.ts';

const MINUTE = 60_000;
const NO_ID = 'f'.repeat(24);

let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;
beforeEach(async () => {
  context = createTestApp();
  admin = await createAdminClient(context);
});
const versionOfSite = async () => (await context.repositories.settings.find()).contentVersion;
const list = async (query = '') => {
  const response = await admin.call('get', `/articles${query}`).expect(200);
  return pageOf(articleListItemSchema).parse(response.body);
};

test('mọi đường dẫn quản trị nội dung đều cần đăng nhập', async () => {
  const paths = [
    ['get', '/articles'],
    ['post', '/articles'],
    ['patch', `/articles/${NO_ID}`],
    ['post', `/articles/${NO_ID}/publish`],
    ['get', '/trash'],
    ['post', `/trash/${NO_ID}/purge`],
    ['get', '/topics'],
    ['put', '/topics/order'],
    ['delete', `/topics/${NO_ID}`],
    ['post', '/media/signature'],
    ['get', '/settings'],
    ['patch', '/settings'],
    ['post', '/site-build'],
  ] as const;
  for (const [method, path] of paths) {
    const response = await request(context.app)[method](`/api/admin${path}`).expect(401);
    expect(errorResponseSchema.parse(response.body).error.code).toBe('UNAUTHENTICATED');
  }
});

describe('tạo và sửa', () => {
  test('nhiều nháp trống cùng tồn tại, dự án có sẵn dàn ý', async () => {
    const [first, second, project] = [
      await admin.create(),
      await admin.create(),
      await admin.create('project'),
    ];
    expect(new Set([first.slug, second.slug, project.slug]).size).toBe(3);
    expect(first).toMatchObject({ status: 'draft', title: '', content: '', version: 1 });
    expect(project.content).toMatch(/What is this[\s\S]*How did I[\s\S]*did I learn/);
    expect((await list()).meta.total).toBe(3);
  });

  test('lưu đủ các trường rồi đọc lại', async () => {
    const [topic, cover] = [await admin.topic('Học máy'), await admin.image()];
    const text = {
      type: 'project' as const,
      title: 'Nơ-ron',
      slug: 'no-ron-tu-dat',
      excerpt: 'Ngắn',
      content: 'Dài',
      references: [
        {
          key: 'sach',
          type: 'manual' as const,
          title: 'Sách',
          authors: null,
          url: null,
          publisher: null,
          publishedDate: null,
          accessedDate: null,
          note: null,
        },
      ],
    };
    const input = { ...text, coverMediaId: cover.id, topicIds: [topic.id] };
    const saved = await admin.edit(await admin.create(), input);
    expect(saved).toMatchObject({
      ...text,
      cover,
      topics: [{ id: topic.id, name: 'Học máy' }],
      version: 2,
      slugLocked: false,
    });
    expect(await admin.get(saved.id)).toEqual(saved);
    // Trường không gửi thì giữ nguyên.
    expect(await admin.edit(saved, { excerpt: 'Khác' })).toMatchObject({
      ...text,
      excerpt: 'Khác',
    });
  });

  test('hai cửa sổ cùng lưu: lần sau bị báo xung đột, nội dung lần trước còn nguyên', async () => {
    const opened = await admin.create();
    await admin.edit(opened, { content: 'cửa sổ 1' });
    const response = await admin.save(opened, { content: 'cửa sổ 2' }).expect(409);
    expect(errorOf(response)).toMatchObject({
      code: 'VERSION_CONFLICT',
      details: { currentVersion: 2 },
    });
    expect((await admin.get(opened.id)).content).toBe('cửa sổ 1');
  });

  test('hai yêu cầu lưu đúng cùng lúc: chỉ một thành công', async () => {
    const opened = await admin.create();
    const responses = await Promise.all(
      ['a', 'b'].map((content) => admin.save(opened, { content })),
    );
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
  });

  test('lưu mà không đổi gì thì phiên bản và ngày cập nhật giữ nguyên', async () => {
    const article = await admin.edit(await admin.create(), { title: 'A' });
    context.advance(MINUTE);
    expect(await admin.edit(article, { title: 'A', topicIds: [] })).toEqual(article);
  });

  test('ngày cập nhật chỉ đổi khi sửa nội dung, không đổi khi gắn chủ đề, đổi loại hay ghim', async () => {
    const topic = await admin.topic('AI');
    const before = await admin.published('A');
    context.advance(MINUTE);
    let article = await admin.edit(before, { topicIds: [topic.id], type: 'project' });
    article = await admin.act(article, 'pin');
    expect(article.contentUpdatedAt).toBe(before.contentUpdatedAt);
    expect(article.updatedAt).not.toBe(before.updatedAt);
    article = await admin.edit(article, { excerpt: 'mới' });
    expect(article.contentUpdatedAt).toBe(context.now().toISOString());
  });

  test('từ chối chủ đề không có, ảnh bìa không có, và bài không có', async () => {
    const article = await admin.create();
    const topic = await admin.save(article, { topicIds: [NO_ID] }).expect(400);
    expect(errorOf(topic).details).toEqual([{ field: 'topicIds', issue: 'INVALID_VALUE' }]);
    const cover = await admin.save(article, { coverMediaId: NO_ID }).expect(409);
    expect(errorOf(cover).code).toBe('MEDIA_NOT_READY');
    await admin.save({ ...article, id: NO_ID }, {}).expect(404);
    await admin.call('get', '/articles/khong-phai-ma').expect(404);
    expect(await admin.get(article.id)).toEqual(article);
  });

  test('danh sách: lọc theo trạng thái, loại, chủ đề, và phân trang', async () => {
    const topic = await admin.topic('AI');
    await admin.published('đã đăng', { topicIds: [topic.id] });
    context.advance(MINUTE);
    await admin.create('project');
    const titles = async (query: string) => (await list(query)).data.map(({ title }) => title);
    expect(await titles('')).toEqual(['', 'đã đăng']);
    expect(await titles('?status=published')).toEqual(['đã đăng']);
    expect(await titles('?type=project')).toEqual(['']);
    expect(await titles(`?topicId=${topic.id}`)).toEqual(['đã đăng']);
    expect(await list('?page=2&pageSize=1')).toMatchObject({
      data: [{ title: 'đã đăng' }],
      meta: { page: 2, pageSize: 1, total: 2 },
    });
    await admin.call('get', '/articles?la=1').expect(400);
  });
});

describe('slug', () => {
  const retitle = (article: AdminArticle, title: string) => admin.edit(article, { title });

  test('đi theo tiêu đề, thêm số khi trùng, kể cả trùng với bài trong thùng rác', async () => {
    const first = await retitle(await admin.create(), 'Đường đi');
    await admin.trash(first);
    const second = await retitle(await admin.create(), 'Đường đi');
    const third = await retitle(await admin.create(), 'Đường, đi!');
    expect([first.slug, second.slug, third.slug]).toEqual(['duong-di', 'duong-di-2', 'duong-di-3']);
    expect((await retitle(third, 'Tên khác')).slug).toBe('ten-khac');
  });

  test('đã tự đặt thì sửa tiêu đề không làm đổi', async () => {
    const own = await admin.edit(await admin.create(), { title: 'Một', slug: 'toi-dat' });
    expect((await retitle(own, 'Hai')).slug).toBe('toi-dat');
  });

  test('tự đặt kèm năm thì không bị nhầm với số chống trùng', async () => {
    const draft = await admin.edit(await admin.create(), {
      title: 'Tổng kết',
      slug: 'tong-ket-2026',
    });
    expect((await retitle(draft, 'Tổng kết năm')).slug).toBe('tong-ket-2026');
  });

  test('tự đặt trùng thì bị từ chối', async () => {
    await admin.edit(await admin.create(), { slug: 'da-co' });
    const other = await admin.create();
    expect(errorOf(await admin.save(other, { slug: 'da-co' }).expect(409)).code).toBe('SLUG_TAKEN');
  });

  test('cố định từ lần đăng đầu tiên, kể cả sau khi gỡ', async () => {
    const published = await admin.published('Tên cũ');
    expect(published).toMatchObject({ slug: 'ten-cu', slugLocked: true });
    const renamed = await retitle(published, 'Tên mới');
    expect(renamed.slug).toBe('ten-cu');
    const draft = await admin.act(renamed, 'unpublish');
    expect(errorOf(await admin.save(draft, { slug: 'khac' }).expect(409)).code).toBe('SLUG_LOCKED');
    expect((await admin.edit(draft, { slug: 'ten-cu', title: 'Lại đổi' })).slug).toBe('ten-cu');
  });
});

describe('đăng, gỡ, ghim', () => {
  test('báo mọi phần còn thiếu trong một lần, kèm số dòng', async () => {
    const article = await admin.edit(await admin.create(), {
      excerpt: '  ',
      content: 'a\n[@sai]\n\n![x](https://noi-la.vn/a.png)\n\n`[@code]`',
    });
    const response = await admin
      .call('post', `/articles/${article.id}/publish`, { version: article.version })
      .expect(422);
    expect(errorOf(response)).toMatchObject({
      code: 'ARTICLE_NOT_PUBLISHABLE',
      details: [
        { field: 'title', issue: 'REQUIRED', line: null },
        { field: 'excerpt', issue: 'REQUIRED', line: null },
        { field: 'slug', issue: 'SLUG_INVALID', line: null },
        { field: 'content', issue: 'CITATION_UNKNOWN', line: 2 },
        { field: 'content', issue: 'IMAGE_NOT_ALLOWED', line: 4 },
      ],
    });
    expect((await admin.get(article.id)).status).toBe('draft');
  });

  test('link có chữ bắt đầu bằng @ vẫn đăng được', async () => {
    const content = 'Dùng [@tanstack/query](https://tanstack.com)';
    expect((await admin.published('A', { content })).status).toBe('published');
  });

  test('nội dung lồng quá sâu: báo lỗi nội dung, không phải lỗi máy chủ', async () => {
    const draft = await admin.edit(await admin.create(), {
      title: 'A',
      excerpt: 'b',
      content: '>'.repeat(20_000),
    });
    const { id, version } = draft;
    const response = await admin.call('post', `/articles/${id}/publish`, { version }).expect(400);
    expect(errorOf(response).details).toEqual([{ field: 'content', issue: 'INVALID_FORMAT' }]);
  });

  test('bài đang đăng không lưu được khi mất phần bắt buộc, nháp thì được', async () => {
    const published = await admin.published('A');
    for (const input of [{ title: '' }, { excerpt: ' ' }, { content: '' }, { content: '[@sai]' }]) {
      const response = await admin.save(published, input).expect(422);
      expect(errorOf(response).code).toBe('ARTICLE_NOT_PUBLISHABLE');
    }
    expect(await admin.get(published.id)).toEqual(published);
    const draft = await admin.act(published, 'unpublish');
    expect((await admin.edit(draft, { content: '' })).content).toBe('');
  });

  test('ngày đăng là lần đăng đầu tiên', async () => {
    const first = await admin.published('A');
    expect(first.publishedAt).toBe(context.now().toISOString());
    context.advance(MINUTE);
    const again = await admin.act(await admin.act(first, 'unpublish'), 'publish');
    expect(again.publishedAt).toBe(first.publishedAt);
  });

  test('không ghim được nháp, gỡ bài thì bỏ ghim', async () => {
    const draft = await admin.create();
    const response = await admin
      .call('post', `/articles/${draft.id}/pin`, { version: 1 })
      .expect(409);
    expect(errorOf(response).code).toBe('ARTICLE_NOT_PUBLISHED');

    const pinned = await admin.act(await admin.published('A'), 'pin');
    expect(pinned.pinned).toBe(true);
    expect((await admin.act(pinned, 'unpin')).pinned).toBe(false);
    const repinned = await admin.act(await admin.get(pinned.id), 'pin');
    expect((await admin.act(repinned, 'unpublish')).pinned).toBe(false);
  });

  test('làm lại việc đã làm thì không đổi gì và không ghi thêm nhật ký', async () => {
    const published = await admin.published('A');
    const { entries } = context.repositories.auditLogs;
    const count = entries.length;
    expect(await admin.act(published, 'publish')).toEqual(published);
    expect(await admin.act(published, 'unpin')).toEqual(published);
    expect(entries).toHaveLength(count);
  });

  test('phiên bản nội dung chỉ tăng khi người đọc thấy khác đi', async () => {
    const draft = await admin.edit(await admin.create(), {
      title: 'A',
      excerpt: 'b',
      content: 'c',
    });
    expect(await versionOfSite()).toBe(0);
    let article = await admin.act(draft, 'publish');
    expect(await versionOfSite()).toBe(1);
    article = await admin.edit(article, { content: 'd' });
    article = await admin.act(article, 'pin');
    await admin.save(article, { title: '' }).expect(422);
    expect(await versionOfSite()).toBe(3);
    article = await admin.act(article, 'unpublish');
    await admin.edit(article, { content: 'e' });
    expect(await versionOfSite()).toBe(4);
  });

  test('ghi nhật ký đăng và gỡ, có tên bài nhưng không có nội dung', async () => {
    await admin.act(await admin.published('Tên bài', { content: 'nội dung riêng' }), 'unpublish');
    const { entries } = context.repositories.auditLogs;
    expect(entries.map(({ action, target }) => [action, target?.title])).toEqual([
      ['article_publish', 'Tên bài'],
      ['article_unpublish', 'Tên bài'],
    ]);
    expect(JSON.stringify([entries, context.logs.text()])).not.toContain('nội dung riêng');
  });
});
