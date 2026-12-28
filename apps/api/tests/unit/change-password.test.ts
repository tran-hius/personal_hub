import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { errorOf } from '../support/admin-client.ts';
import { codeOf, deviceOf, loginTo } from '../support/owner.ts';
import { PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';

const NEW_PASSWORD = 'mat khau hoan toan moi';
let context: ReturnType<typeof createTestApp>;
let device: ReturnType<typeof deviceOf>;

beforeEach(async () => {
  context = createTestApp();
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
  device = deviceOf(context, await loginTo(context).expect(200));
});
const change = (body: object = {}, from = device) =>
  from.call('post', '/account/password', {
    currentPassword: PASSWORD,
    newPassword: NEW_PASSWORD,
    ...body,
  });

test('đổi xong: mật khẩu cũ hết dùng được, máy khác bị đăng xuất, máy này thì không', async () => {
  const other = deviceOf(context, await loginTo(context).expect(200));
  await change().expect(204);
  await loginTo(context).expect(401);
  await loginTo(context, { password: NEW_PASSWORD }).expect(200);
  await other.refresh().expect(401);
  await device.refresh().expect(200);

  await context.services.monitor.flush();
  const { securityAlerts, auditLogs } = context.repositories;
  expect(securityAlerts.alerts.map(({ kind }) => kind)).toContain('password_changed');
  expect(auditLogs.entries.map(({ action }) => action)).toContain('password_change');
  expect(JSON.stringify([context.logs.text(), auditLogs.entries])).not.toContain(NEW_PASSWORD);
});

test('sai mật khẩu cũ 5 lần thì phải đợi, nhưng vẫn viết bài được', async () => {
  for (const attemptsLeft of [4, 3, 2, 1, 0]) {
    const response = await change({ currentPassword: 'sai mat khau' }).expect(403);
    expect(errorOf(response)).toMatchObject({
      code: 'PASSWORD_INCORRECT',
      details: { attemptsLeft },
    });
  }
  await change().expect(429);
  await device.call('post', '/articles', { type: 'post' }).expect(201);
  await loginTo(context).expect(200);
});

test('đang bật 2 lớp thì phải có mã', async () => {
  const { secret } = await device.turnOn();
  expect(errorOf(await change().expect(401)).code).toBe('TWO_FACTOR_REQUIRED');
  await change({ code: '000000' }).expect(403);
  await change({ code: codeOf(context, secret) }).expect(204);
});

test('biết mật khẩu cũng không thử mã được quá 5 lần', async () => {
  const { secret } = await device.turnOn();
  for (let index = 0; index < 5; index++) await change({ code: '000000' }).expect(403);
  await change({ code: codeOf(context, secret) }).expect(429);
});

test('thiết bị đã bị đăng xuất từ xa thì không đổi được gì, dù token chưa hết hạn', async () => {
  const other = deviceOf(context, await loginTo(context).expect(200));
  await device.call('delete', '/sessions').expect(204);
  await change({}, other).expect(401);
  await other.call('post', '/account/two-factor/setup').expect(401);
  await loginTo(context).expect(200);
});

test('chưa đăng nhập thì không vào được', async () => {
  for (const path of ['password', 'two-factor/setup', 'two-factor/enable', 'two-factor/disable'])
    await request(context.app).post(`/api/admin/account/${path}`).send({}).expect(401);
  await request(context.app).get('/api/admin/account/two-factor').expect(401);
});

test('đổi mật khẩu thì gỡ luôn phần khóa mã do kẻ biết mật khẩu cũ gây ra', async () => {
  const { secret } = await device.turnOn();
  for (let index = 0; index < 6; index++) await loginTo(context, { code: '000000' });
  await loginTo(context, { code: codeOf(context, secret) }).expect(429);
  await change({ code: codeOf(context, secret) }).expect(204);
  context.advance(60_000);
  const credentials = { password: NEW_PASSWORD, code: codeOf(context, secret) };
  await loginTo(context, credentials).expect(200);
});
