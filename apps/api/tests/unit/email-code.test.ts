import { dataOf, recoveryCodesSchema, twoFactorStatusSchema } from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { errorOf } from '../support/admin-client.ts';
import { codeOf, cookiesOf, deviceOf, loginTo } from '../support/owner.ts';
import { ORIGIN, PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';

const MINUTE = 60_000;
let context: ReturnType<typeof createTestApp>;
let device: ReturnType<typeof deviceOf>;

const open = async (options: Parameters<typeof createTestApp>[0] = {}) => {
  context = createTestApp({ clientIpHeader: 'cf-connecting-ip', ...options });
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
  device = deviceOf(context, await loginTo(context).expect(200));
};
beforeEach(() => open());

const codeMails = () =>
  context.mailSender.attempts.filter(({ subject }) => subject.includes('sign-in code'));
const lastCode = () => /^\d{6}$/m.exec(codeMails().at(-1)?.text ?? '')?.[0] ?? 'không có mã';
const askFor = (password = PASSWORD, from: { address?: string; cookie?: string } = {}) =>
  request(context.app)
    .post('/api/auth/email-code')
    .set({
      Origin: ORIGIN,
      'CF-Connecting-IP': from.address ?? '10.0.0.1',
      Cookie: from.cookie ?? '',
    })
    .send({ username: USERNAME, password });
const turnOnByEmail = async () => {
  await device.call('post', '/account/two-factor/email-code').expect(204);
  const response = await device
    .call('post', '/account/two-factor/enable-email', { password: PASSWORD, code: lastCode() })
    .expect(200);
  return dataOf(recoveryCodesSchema).parse(response.body).data.recoveryCodes;
};
const status = async () =>
  dataOf(twoFactorStatusSchema).parse((await device.call('get', '/account/two-factor')).body).data;

describe('chỉ dùng email', () => {
  test('bật, đăng nhập bằng mã trong thư, mã đó không dùng lại được', async () => {
    expect(await status()).toMatchObject({ enabledAt: null, hasApp: false, canEmail: true });
    expect(await turnOnByEmail()).toHaveLength(10);
    expect(await status()).toMatchObject({ hasApp: false, recoveryCodesLeft: 10 });

    const response = await loginTo(context).expect(401);
    expect(errorOf(response)).toMatchObject({
      code: 'TWO_FACTOR_REQUIRED',
      details: { hasApp: false, hasEmail: true },
    });
    await askFor().expect(204);
    const code = lastCode();
    await loginTo(context, { code }).expect(200);
    await loginTo(context, { code }).expect(403);
  });

  test('mã dùng để bật không dùng được để đăng nhập', async () => {
    await turnOnByEmail();
    await loginTo(context, { code: lastCode() }).expect(403);
  });

  test('sai mã thì chưa bật', async () => {
    await device.call('post', '/account/two-factor/email-code').expect(204);
    const code = lastCode() === '000000' ? '000001' : '000000';
    const input = { password: PASSWORD, code };
    const response = await device
      .call('post', '/account/two-factor/enable-email', input)
      .expect(403);
    expect(errorOf(response).code).toBe('TWO_FACTOR_INCORRECT');
    expect((await status()).enabledAt).toBeNull();
  });

  test('đăng nhập dở bằng mỗi mật khẩu đúng lúc bật bằng email cũng không vào được', async () => {
    const stale = await context.repositories.admins.find();
    await turnOnByEmail();
    vi.spyOn(context.repositories.admins, 'find').mockResolvedValueOnce(stale);
    await loginTo(context).expect(401);
  });

  test('mã dự phòng vẫn dùng được khi dịch vụ email hỏng', async () => {
    const [recovery = ''] = await turnOnByEmail();
    context.mailSender.failures = 9;
    expect(errorOf(await askFor().expect(502)).code).toBe('UPSTREAM_FAILED');
    await loginTo(context, { code: recovery }).expect(200);
  });
});

describe('có ứng dụng, dùng email làm dự phòng', () => {
  test('mã của ứng dụng và mã qua email đều vào được', async () => {
    const { secret } = await device.turnOn();
    expect(errorOf(await loginTo(context).expect(401)).details).toEqual({
      hasApp: true,
      hasEmail: true,
    });
    await askFor().expect(204);
    await loginTo(context, { code: lastCode() }).expect(200);
    await loginTo(context, { code: codeOf(context, secret) }).expect(200);
  });

  test('đang đăng nhập thì xin mã để đổi mật khẩu được', async () => {
    await device.turnOn();
    await device.call('post', '/account/two-factor/email-code').expect(204);
    await device
      .call('post', '/account/password', {
        currentPassword: PASSWORD,
        newPassword: 'mat khau hoan toan moi',
        code: lastCode(),
      })
      .expect(204);
  });
});

describe('mã hết dùng được', () => {
  test('quá 10 phút', async () => {
    await turnOnByEmail();
    await askFor().expect(204);
    context.advance(9 * MINUTE);
    const code = lastCode();
    context.advance(MINUTE);
    await loginTo(context, { code }).expect(403);
    await askFor().expect(204);
    context.advance(9 * MINUTE);
    await loginTo(context, { code: lastCode() }).expect(200);
  });

  test('đã xin mã mới', async () => {
    await turnOnByEmail();
    await askFor().expect(204);
    const old = lastCode();
    do await askFor().expect(204);
    while (lastCode() === old);
    await loginTo(context, { code: old }).expect(403);
    await loginTo(context, { code: lastCode() }).expect(200);
  });
});

describe('chống lạm dụng', () => {
  test('sai mật khẩu thì không gửi gì, lời báo giống hệt lúc đăng nhập sai', async () => {
    await turnOnByEmail();
    const before = codeMails().length;
    const asked = await askFor('sai mat khau').expect(401);
    const signedIn = await loginTo(context, { password: 'sai mat khau' }).expect(401);
    expect(asked.body).toEqual(signedIn.body);
    expect(codeMails()).toHaveLength(before);
  });

  test('xin mã với mật khẩu sai cũng bị tính lượt như đăng nhập', async () => {
    for (let index = 0; index < 5; index++) await askFor('sai mat khau').expect(401);
    await loginTo(context).expect(429);
  });

  test('máy lạ chỉ xin được 5 mã mỗi giờ dù đổi địa chỉ, máy quen vẫn xin được', async () => {
    await turnOnByEmail();
    const cookie = cookiesOf(await device.refresh().expect(200));
    for (let index = 0; index < 5; index++)
      await askFor(PASSWORD, { address: `10.7.0.${index}` }).expect(204);
    const blocked = await askFor(PASSWORD, { address: '10.7.0.9' }).expect(429);
    expect(errorOf(blocked).code).toBe('RATE_LIMITED');
    await askFor(PASSWORD, { address: '10.7.0.10', cookie }).expect(204);
    context.advance(61 * MINUTE);
    await askFor(PASSWORD, { address: '10.7.0.11' }).expect(204);
  });

  test('kẻ biết mật khẩu xin mã liên tục không làm hỏng mã của máy quen, và mã của nó không dùng ở máy khác được', async () => {
    await turnOnByEmail();
    const known = { address: '10.0.0.1', cookie: cookiesOf(await device.refresh().expect(200)) };
    await askFor(PASSWORD, known).expect(204);
    const mine = lastCode();
    await askFor(PASSWORD, { address: '10.9.0.1' }).expect(204);
    const theirs = lastCode();
    await loginTo(context, { code: mine }, { address: '10.9.0.1' }).expect(403);
    await loginTo(context, { code: theirs }, known).expect(403);
    await loginTo(context, { code: mine }, known).expect(200);
  });

  test('mọi máy lạ cộng lại chỉ xin được 20 mã mỗi ngày, để còn phần gửi cho cảnh báo', async () => {
    await turnOnByEmail();
    const before = codeMails().length;
    for (let hour = 0; hour < 5; hour++) {
      for (let index = 0; index < 5; index++)
        await askFor(PASSWORD, { address: `10.${hour}.1.${index}` });
      context.advance(61 * MINUTE);
    }
    expect(codeMails().length - before).toBe(20);
  });

  test('chủ trang hay dùng cửa sổ ẩn danh: đăng nhập được thì các lần xin mã trước không tính nữa', async () => {
    await turnOnByEmail();
    for (let time = 0; time < 25; time++) {
      const from = { address: `10.6.0.${time}` };
      await askFor(PASSWORD, from).expect(204);
      await loginTo(context, { code: lastCode() }, from).expect(200);
      context.advance(20 * 60 * MINUTE);
    }
  });

  test('máy lạ xin mã với mật khẩu đúng luôn để lại dấu vết, kể cả khi không gửi được gì', async () => {
    const traces = () =>
      context.repositories.auditLogs.entries.filter(({ action }) => action === 'second_step_failed')
        .length;
    await askFor(PASSWORD, { address: '10.9.0.1' }).expect(409);
    expect(traces()).toBe(1);
    const cookie = cookiesOf(await device.refresh().expect(200));
    await askFor(PASSWORD, { cookie }).expect(409);
    expect(traces()).toBe(1);
  });

  test('nhập sai quá 5 lần thì mã đúng cũng bị từ chối, cả lúc đăng nhập lẫn lúc bật', async () => {
    const wrongOf = (code: string) => (code === '000000' ? '000001' : '000000');
    const enable = (code: string) =>
      device.call('post', '/account/two-factor/enable-email', { password: PASSWORD, code });
    await device.call('post', '/account/two-factor/email-code').expect(204);
    for (let index = 0; index < 5; index++) await enable(wrongOf(lastCode())).expect(403);
    await enable(lastCode()).expect(429);

    context.advance(24 * 60 * MINUTE);
    device = deviceOf(context, await loginTo(context).expect(200));
    await turnOnByEmail();
    await askFor().expect(204);
    for (let index = 0; index < 5; index++)
      await loginTo(context, { code: wrongOf(lastCode()) }, { address: `10.8.0.${index}` });
    await loginTo(context, { code: lastCode() }, { address: '10.8.0.9' }).expect(429);
  });

  test('máy vừa bị đăng xuất từ xa không xin được mã nữa', async () => {
    await context.repositories.refreshTokens.revokeAll(context.now());
    await device.call('post', '/account/two-factor/email-code').expect(401);
    expect(codeMails()).toEqual([]);
  });

  test('gửi hỏng: mã đã nhận trước đó vẫn dùng được, xin lại được ngay, log có lý do', async () => {
    await turnOnByEmail();
    const known = { cookie: cookiesOf(await device.refresh().expect(200)) };
    await askFor(PASSWORD, known).expect(204);
    const delivered = lastCode();
    context.mailSender.failures = 4;
    for (let index = 0; index < 4; index++) await askFor(PASSWORD, known).expect(502);
    expect(context.logs.text()).toContain('dịch vụ email hỏng');
    await loginTo(context, { code: delivered }, known).expect(200);
    await askFor(PASSWORD, known).expect(204);
  });

  test('thư gửi lúc đang đăng nhập nói khác: có người đang dùng tài khoản', async () => {
    await device.call('post', '/account/two-factor/email-code').expect(204);
    expect(codeMails().at(-1)?.text).toMatch(/someone is signed in/i);
  });

  test('thư nói rõ phải làm gì nếu không phải bạn vừa đăng nhập', async () => {
    await turnOnByEmail();
    await askFor().expect(204);
    expect(codeMails().at(-1)?.text).toMatch(/someone knows your password/i);
  });

  test('2 lớp đang tắt thì không gửi mã đăng nhập', async () => {
    expect(errorOf(await askFor().expect(409)).code).toBe('TWO_FACTOR_NOT_ON');
    expect(codeMails()).toEqual([]);
  });

  test('chưa đăng nhập thì không gọi được các đường của tài khoản, trang lạ cũng vậy', async () => {
    for (const path of ['email-code', 'enable-email'])
      await request(context.app).post(`/api/admin/account/two-factor/${path}`).expect(401);
    await request(context.app)
      .post('/api/auth/email-code')
      .set('Origin', 'https://trang-la.example')
      .send({ username: USERNAME, password: PASSWORD })
      .expect(403);
  });

  test('mã không nằm trong database hay log', async () => {
    await turnOnByEmail();
    await askFor().expect(204);
    const { admins, auditLogs, emailCodes } = context.repositories;
    const written = JSON.stringify([
      admins.admin,
      [...emailCodes.codes.values()],
      auditLogs.entries,
    ]);
    expect(emailCodes.codes.size).toBeGreaterThan(0);
    expect(written + context.logs.text()).not.toContain(lastCode());
  });
});

test('chưa cài email thì mọi thứ như cũ, và nói rõ khi có người gọi thẳng', async () => {
  await open({ hasEmail: false });
  expect((await status()).canEmail).toBe(false);
  const response = await device.call('post', '/account/two-factor/email-code').expect(409);
  expect(errorOf(response).code).toBe('EMAIL_NOT_CONFIGURED');
  const { secret } = await device.turnOn();
  expect(errorOf(await loginTo(context).expect(401)).details).toEqual({
    hasApp: true,
    hasEmail: false,
  });
  await askFor().expect(409);
  await loginTo(context, { code: codeOf(context, secret) }).expect(200);
});
