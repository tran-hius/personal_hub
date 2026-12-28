import { trashListSchema, type AdminArticle, type TrashItem } from '@personal-hub/shared';
import { beforeEach, describe, expect, test } from 'vitest';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { createTestApp, PASSWORD, USERNAME } from '../support/test-app.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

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
const list = async () =>
  trashListSchema.parse((await admin.call('get', '/trash').expect(200)).body);
const exists = async ({ id }: { id: string }) =>
  (await context.repositories.articles.find(id)) !== null;
const lastEntry = () => context.repositories.auditLogs.entries.at(-1);

test('bài đang ghim vào thùng rác rồi khôi phục: về nháp, không ghim, nội dung còn đủ', async () => {
  const pinned = await admin.act(await admin.published('Bài', { content: 'giữ' }), 'pin');
  const item = await admin.trash(pinned);
  const now = context.now().getTime();
  expect(item).toMatchObject({
    title: 'Bài',
    deletedAt: new Date(now).toISOString(),
    purgeAt: new Date(now + 48 * HOUR).toISOString(),
  });
  expect(await list()).toMatchObject({
    data: [item],
    meta: { total: 1, serverTime: new Date(now).toISOString() },
  });
  expect((await context.services.publicContent.getSnapshot()).articles).toEqual([]);

  await admin.restore(item).expect(200);
  expect(await admin.get(pinned.id)).toMatchObject({
    status: 'draft',
    pinned: false,
    content: 'giữ',
    slug: pinned.slug,
    publishedAt: pinned.publishedAt,
  });
  expect((await list()).data).toEqual([]);
  expect(context.repositories.auditLogs.entries.slice(-2).map(({ action }) => action)).toEqual([
    'article_trash',
    'article_restore',
  ]);
});

test('khôi phục được tới 47 giờ 59 phút, đủ 48 giờ thì không, dù chưa dọn', async () => {
  const [first, second] = [
    await admin.trash(await admin.create()),
    await admin.trash(await admin.create()),
  ];
  await advance(48 * HOUR - MINUTE);
  await admin.restore(first).expect(200);
  await advance(MINUTE);
  expect(errorOf(await admin.restore(second).expect(404)).code).toBe('NOT_FOUND');
  await admin.purge(second, PASSWORD).expect(404);
  await admin.call('get', `/articles/${second.id}`).expect(404);
  expect((await list()).data).toEqual([]);
  expect(await exists(second)).toBe(true);
});

test('bài trong thùng rác không xem, sửa, đăng, ghim hay xóa lần nữa được', async () => {
  const article = await admin.published('A');
  const { id, version } = await admin.trash(article);
  const inTrash = { ...article, version };
  const responses = [
    await admin.call('get', `/articles/${id}`),
    await admin.save(inTrash, { title: 'B' }),
    ...(await Promise.all(
      ['publish', 'unpublish', 'pin', 'unpin', 'trash'].map((action) =>
        admin.call('post', `/articles/${id}/${action}`, { version }),
      ),
    )),
  ];
  for (const response of responses) expect(errorOf(response).code).toBe('ARTICLE_IN_TRASH');
});

describe('xóa hẳn', () => {
  let item: TrashItem;
  beforeEach(async () => {
    item = await admin.trash(await admin.published('Bài'));
  });

  test('đúng mật khẩu thì mất hẳn, có nhật ký, và slug dùng lại được', async () => {
    await admin.purge(item, PASSWORD).expect(204);
    expect(await exists(item)).toBe(false);
    expect(lastEntry()).toMatchObject({
      action: 'article_purge',
      actor: 'owner',
      result: 'success',
      target: { id: item.id, title: 'Bài' },
    });
    expect((await admin.published('Bài')).slug).toBe('bai');
    await admin.purge(item, PASSWORD).expect(404);
  });

  test('thiếu hoặc sai mật khẩu thì bài còn nguyên', async () => {
    const { id, version } = item;
    await admin.call('post', `/trash/${id}/purge`, { version }).expect(400);
    const response = await admin.purge(item, 'sai mat khau roi').expect(403);
    expect(errorOf(response)).toMatchObject({
      code: 'PASSWORD_INCORRECT',
      details: { attemptsLeft: 4 },
    });
    expect(await exists(item)).toBe(true);
    expect(lastEntry()).toMatchObject({ action: 'article_purge', result: 'failure' });
    expect(context.logs.text()).not.toContain('sai mat khau roi');
  });

  test('sai 5 lần thì bị chặn dù đúng mật khẩu, vẫn viết bài được, 15 phút sau thử lại được', async () => {
    for (let i = 0; i < 5; i++) await admin.purge(item, 'sai mat khau roi').expect(403);
    const blocked = await admin.purge(item, PASSWORD).expect(429);
    expect(errorOf(blocked)).toMatchObject({
      code: 'TOO_MANY_ATTEMPTS',
      details: { retryAfterSeconds: 900 },
    });
    expect(await exists(item)).toBe(true);
    await admin.edit(await admin.create(), { title: 'vẫn viết được' });

    const login = { username: USERNAME, password: PASSWORD };
    await expect(
      context.services.auth.login(login, { network: '10.0.0.1' }),
    ).resolves.toBeDefined();
    // Đăng nhập đúng không được xóa số lần sai của việc xóa hẳn.
    await admin.purge(item, PASSWORD).expect(429);

    await advance(15 * MINUTE);
    await admin.purge(item, PASSWORD).expect(204);
  });

  test('bài đã được khôi phục ở tab khác thì không xóa, và không mất lượt thử', async () => {
    await admin.restore(item).expect(200);
    expect(errorOf(await admin.purge(item, PASSWORD).expect(409)).code).toBe('VERSION_CONFLICT');
    const current = await admin.get(item.id);
    const response = await admin.purge(current, 'sai mat khau roi').expect(409);
    expect(errorOf(response).code).toBe('ARTICLE_NOT_IN_TRASH');
    expect(await exists(item)).toBe(true);
  });

  test('khôi phục chen vào đúng lúc đang so mật khẩu: bài còn nguyên', async () => {
    const { admins } = context.repositories;
    const find = admins.find;
    admins.find = async () => {
      admins.find = find;
      await admin.restore(item).expect(200);
      return find();
    };
    await admin.purge(item, PASSWORD).expect(409);
    expect(await exists(item)).toBe(true);
  });

  test('bài đang đăng không xóa thẳng được', async () => {
    const live: AdminArticle = await admin.published('Khác');
    expect(errorOf(await admin.purge(live, PASSWORD).expect(409)).code).toBe(
      'ARTICLE_NOT_IN_TRASH',
    );
  });
});
