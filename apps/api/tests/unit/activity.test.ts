import {
  auditLogSchema,
  dataOf,
  deviceSessionSchema,
  mediaItemSchema,
  pageOf,
  type LoginInput,
} from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { z } from 'zod';
import { createAdminClient, type AdminClient } from '../support/admin-client.ts';
import { ORIGIN, PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';
import { deviceName } from '../../src/utils/device-name.ts';

const DAY = 24 * 60 * 60_000;
const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/20.0 Mobile/15E148 Safari/604.1';
const credentials: LoginInput = { username: USERNAME, password: PASSWORD };
let context: ReturnType<typeof createTestApp>;

beforeEach(async () => {
  context = createTestApp();
  await context.services.accounts.create(credentials);
});

describe('thiết bị đang đăng nhập', () => {
  const signIn = async (userAgent: string) => {
    const response = await request(context.app)
      .post('/api/auth/login')
      .set({ Origin: ORIGIN, 'User-Agent': userAgent })
      .send(credentials)
      .expect(200);
    const { accessToken } = (response.body as { data: { accessToken: string } }).data;
    const cookie = String(response.get('Set-Cookie')?.[0]).split(';')[0] ?? '';
    const call = (method: 'get' | 'delete', path: string) =>
      request(context.app)[method](`/api/admin${path}`).auth(accessToken, { type: 'bearer' });
    return {
      call,
      refresh: () =>
        request(context.app).post('/api/auth/refresh').set({ Origin: ORIGIN, Cookie: cookie }),
      list: async () =>
        dataOf(z.array(deviceSessionSchema)).parse((await call('get', '/sessions')).body).data,
    };
  };

  test('liệt kê theo thiết bị, chỉ rõ phiên đang dùng, gia hạn không sinh thêm dòng', async () => {
    const computer = await signIn(CHROME);
    context.advance(60_000);
    const phone = await signIn(IPHONE);
    await phone.refresh().expect(200);
    const startedAt = '2026-12-27T02:00:00.000Z';
    expect(await computer.list()).toMatchObject([
      { device: 'Safari on iPhone', isCurrent: false },
      { device: 'Chrome on Windows', isCurrent: true, startedAt, lastUsedAt: startedAt },
    ]);
  });

  test('đăng xuất từ xa một thiết bị: thiết bị đó không gia hạn được nữa', async () => {
    const computer = await signIn(CHROME);
    const phone = await signIn(IPHONE);
    const target = (await computer.list()).find(({ isCurrent }) => !isCurrent);
    await computer.call('delete', `/sessions/${target?.id}`).expect(204);
    await phone.refresh().expect(401);
    await computer.refresh().expect(200);
    await computer.call('delete', `/sessions/${target?.id}`).expect(404);
    expect(context.repositories.auditLogs.entries.at(-1)?.action).toBe('session_revoke');
  });

  test('đăng xuất mọi thiết bị khác thì phiên đang dùng vẫn còn', async () => {
    const computer = await signIn(CHROME);
    const others = [await signIn(IPHONE), await signIn(IPHONE)];
    await computer.call('delete', '/sessions').expect(204);
    for (const other of others) await other.refresh().expect(401);
    expect(await computer.list()).toHaveLength(1);
    await computer.call('delete', '/sessions').expect(204);
  });

  test('thiết bị vừa bị đăng xuất từ xa không đăng xuất ngược được chủ trang', async () => {
    const [computer, phone] = [await signIn(CHROME), await signIn(IPHONE)];
    await computer.call('delete', '/sessions').expect(204);
    await phone.call('delete', '/sessions').expect(401);
    await computer.refresh().expect(200);
  });

  test('token không có mã phiên thì không được đăng xuất hộ, kẻo tự đăng xuất chính mình', async () => {
    const phone = await signIn(IPHONE);
    const oldToken = await context.services.accessTokens.issue();
    await request(context.app)
      .delete('/api/admin/sessions')
      .auth(oldToken, { type: 'bearer' })
      .expect(401);
    await phone.refresh().expect(200);
  });
});

test.each([
  [CHROME, 'Chrome on Windows'],
  [CHROME.replace('Safari/537.36', 'Safari/537.36 Edg/150.0'), 'Edge on Windows'],
  [IPHONE, 'Safari on iPhone'],
  ['Mozilla/5.0 (Android 16; Mobile; rv:150.0) Gecko/150.0 Firefox/150.0', 'Firefox on Android'],
  ['curl/8.0', 'Other browser'],
  [undefined, 'Other browser'],
])('tên thiết bị của %s', (userAgent, name) => {
  expect(deviceName(userAgent)).toBe(name);
});

describe('nhật ký và kho ảnh', () => {
  let admin: AdminClient;
  beforeEach(async () => {
    admin = await createAdminClient(context);
  });

  test('nhật ký mới nhất trước, có phân trang', async () => {
    const article = await admin.published('Bài A');
    context.advance(1000);
    await admin.act(article, 'unpublish');
    const response = await admin.call('get', '/audit-logs?pageSize=2').expect(200);
    const { data, meta } = pageOf(auditLogSchema).parse(response.body);
    expect(data.map(({ action }) => action)).toEqual(['article_unpublish', 'article_publish']);
    expect(data[0]).toMatchObject({ actor: 'owner', target: { id: article.id, title: 'Bài A' } });
    expect(meta.total).toBe(3);
  });

  test('mỗi ảnh cho biết đang dùng ở đâu, ảnh không dùng thì có ngày dọn', async () => {
    const used = await admin.image();
    context.advance(1000);
    const [inAbout, unused] = [await admin.image(), await admin.image()];
    await admin.ticket();
    const article = await admin.edit(await admin.create(), {
      title: 'Có ảnh',
      content: `![](${used.url})`,
    });
    await admin.trash(article);
    await admin.settings({ aboutContent: `![](${inAbout.url})` });

    const list = async () =>
      pageOf(mediaItemSchema).parse((await admin.call('get', '/media').expect(200)).body);
    const { data, meta } = await list();
    const find = (id: string) => data.find((item) => item.id === id);
    expect(meta.total).toBe(3);
    expect(data.at(-1)?.id).toBe(used.id);
    expect(find(used.id)).toMatchObject({
      usedBy: [{ id: article.id, title: 'Có ảnh', isInTrash: true }],
      isInAbout: false,
      cleanupAt: null,
    });
    expect(find(inAbout.id)).toMatchObject({ usedBy: [], isInAbout: true, cleanupAt: null });
    expect(find(unused.id)?.cleanupAt).toBe(
      new Date(context.now().getTime() + 7 * DAY).toISOString(),
    );
  });
});
