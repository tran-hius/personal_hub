import { dataOf, twoFactorSetupSchema, twoFactorStatusSchema } from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { errorOf } from '../support/admin-client.ts';
import { codeOf, cookiesOf, deviceOf, loginTo } from '../support/owner.ts';
import { ORIGIN, PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';

const MINUTE = 60_000;
const WRONG = '000000';
let context: ReturnType<typeof createTestApp>;
let device: ReturnType<typeof deviceOf>;

beforeEach(async () => {
  context = createTestApp({ clientIpHeader: 'cf-connecting-ip' });
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
  device = deviceOf(context, await loginTo(context).expect(200));
});

const alerts = async () => {
  await context.services.monitor.flush();
  return context.repositories.securityAlerts.alerts.map(({ kind }) => kind);
};
const actions = () => context.repositories.auditLogs.entries.map(({ action }) => action);
const status = async () =>
  dataOf(twoFactorStatusSchema).parse((await device.call('get', '/account/two-factor')).body).data;

describe('bật', () => {
  test('xin khóa thì chưa có gì thay đổi, địa chỉ trong mã QR đúng dạng', async () => {
    const response = await device.call('post', '/account/two-factor/setup').expect(200);
    const { secret, uri } = dataOf(twoFactorSetupSchema).parse(response.body).data;
    expect(uri).toBe(`otpauth://totp/HieuTran.in?secret=${secret}&issuer=HieuTran.in`);
    expect(await status()).toMatchObject({ enabledAt: null, recoveryCodesLeft: 0 });
    await loginTo(context).expect(200);
  });

  test('nhập đúng mật khẩu và mã thì bật, nhận 10 mã dự phòng khác nhau', async () => {
    const { recoveryCodes } = await device.turnOn();
    expect(new Set(recoveryCodes).size).toBe(10);
    for (const code of recoveryCodes) expect(code).toMatch(/^[A-Z2-7]{5}-[A-Z2-7]{5}$/);
    expect(await status()).toEqual({
      enabledAt: '2026-12-27T02:00:00.000Z',
      recoveryCodesLeft: 10,
      hasApp: true,
      canEmail: true,
    });
    expect(actions()).toContain('two_factor_enable');
  });

  test.each([
    ['sai mật khẩu', { password: 'sai mat khau' }, 'PASSWORD_INCORRECT'],
    ['sai mã', { code: WRONG }, 'TWO_FACTOR_INCORRECT'],
  ])('%s thì vẫn tắt', async (_name, change, code) => {
    const setup = await device.call('post', '/account/two-factor/setup');
    const { secret } = dataOf(twoFactorSetupSchema).parse(setup.body).data;
    const input = { password: PASSWORD, secret, code: codeOf(context, secret), ...change };
    const response = await device.call('post', '/account/two-factor/enable', input).expect(403);
    expect(errorOf(response)).toMatchObject({ code, details: { attemptsLeft: 4 } });
    expect((await status()).enabledAt).toBeNull();
  });

  test('đang bật thì không bật đè lên được', async () => {
    const { secret } = await device.turnOn();
    await device.call('post', '/account/two-factor/setup').expect(409);
    const input = { password: PASSWORD, secret, code: codeOf(context, secret) };
    await device.call('post', '/account/two-factor/enable', input).expect(409);
  });

  test('bật xong thì thiết bị khác bị đăng xuất, thiết bị đang dùng thì không', async () => {
    const other = deviceOf(context, await loginTo(context).expect(200));
    await device.turnOn();
    await other.refresh().expect(401);
    await device.refresh().expect(200);
  });
});

describe('đăng nhập khi đang bật', () => {
  test('thiếu mã thì được hỏi mã, có mã thì vào, mã đó không dùng lại được', async () => {
    const { secret } = await device.turnOn();
    const response = await loginTo(context).expect(401);
    expect(errorOf(response).code).toBe('TWO_FACTOR_REQUIRED');
    expect(response.get('Set-Cookie')).toBeUndefined();

    const code = codeOf(context, secret);
    await loginTo(context, { code }).expect(200);
    const again = await loginTo(context, { code }).expect(403);
    expect(errorOf(again).code).toBe('TWO_FACTOR_INCORRECT');
  });

  test('mã vừa dùng để bật không dùng được để đăng nhập', async () => {
    const { code } = await device.turnOn();
    context.advance(-MINUTE);
    await loginTo(context, { code }).expect(403);
  });

  test('hai request cùng gửi một mã đúng thì chỉ một cái vào được', async () => {
    const { secret } = await device.turnOn();
    const code = codeOf(context, secret);
    const responses = await Promise.all([loginTo(context, { code }), loginTo(context, { code })]);
    expect(responses.map(({ status: code }) => code).toSorted()).toEqual([200, 403]);
  });

  test('mã dự phòng vào được đúng một lần, gõ thường và thiếu gạch vẫn nhận', async () => {
    const { recoveryCodes } = await device.turnOn();
    const code = ` ${recoveryCodes[0]?.toLowerCase().replace('-', ' ')} `;
    await loginTo(context, { code }).expect(200);
    await loginTo(context, { code }).expect(403);
    expect((await status()).recoveryCodesLeft).toBe(9);
  });

  test('sai mật khẩu thì không lộ là có bật 2 lớp', async () => {
    const before = await loginTo(context, { password: 'sai mat khau' }).expect(401);
    const { secret } = await device.turnOn();
    const after = await loginTo(context, { password: 'sai mat khau' }).expect(401);
    const withCode = await loginTo(context, {
      password: 'sai mat khau',
      code: codeOf(context, secret),
    }).expect(401);
    expect(after.body).toEqual(before.body);
    expect(withCode.body).toEqual(before.body);
  });

  test('biết mật khẩu mà thử mã từ nhiều địa chỉ: chỉ được 5 lần, và báo ngay', async () => {
    const { secret } = await device.turnOn();
    const attempt = (index: number, code = WRONG) =>
      loginTo(context, { code }, { address: `10.9.0.${index}` });
    for (let index = 0; index < 5; index++) await attempt(index).expect(403);
    expect(await alerts()).toContain('wrong_codes');
    // Chỉ gõ mật khẩu đúng không làm bộ đếm mã chạy lại từ đầu.
    await loginTo(context, {}, { address: '10.9.1.1' }).expect(401);
    await attempt(6, codeOf(context, secret)).expect(429);

    context.advance(16 * MINUTE);
    await attempt(7, codeOf(context, secret)).expect(200);
  });

  test('người lạ thử hết lượt mã thì máy từng đăng nhập vẫn vào được', async () => {
    const { secret } = await device.turnOn();
    const cookie = cookiesOf(await device.refresh().expect(200));
    for (let index = 0; index < 6; index++)
      await loginTo(context, { code: WRONG }, { address: `10.9.0.${index}` });
    await loginTo(context, { code: codeOf(context, secret) }, { cookie }).expect(200);
  });

  test('chỉ báo máy mới khi đã qua cả hai lớp', async () => {
    const { secret } = await device.turnOn();
    const count = async () => (await alerts()).filter((kind) => kind === 'new_device').length;
    const before = await count();
    await loginTo(context).expect(401);
    await loginTo(context, { code: WRONG }).expect(403);
    expect(await count()).toBe(before);
    await loginTo(context, { code: codeOf(context, secret) }).expect(200);
    expect(await count()).toBe(before + 1);
  });
});

describe('các lỗ tìm được khi review ngày 29/12/2026', () => {
  test('đang đăng nhập dở bằng mỗi mật khẩu đúng lúc 2 lớp được bật thì không vào được', async () => {
    const { admins } = context.repositories;
    const setup = await device.call('post', '/account/two-factor/setup').expect(200);
    const { secret } = dataOf(twoFactorSetupSchema).parse(setup.body).data;
    const stale = await admins.find();
    const input = { password: PASSWORD, secret, code: codeOf(context, secret) };
    await device.call('post', '/account/two-factor/enable', input).expect(200);
    // Lần đăng nhập này đã đọc tài khoản từ trước khi bật.
    vi.spyOn(admins, 'find').mockResolvedValueOnce(stale);
    await loginTo(context).expect(401);
  });

  test('dò thật chậm vẫn bị khóa và vẫn bị báo, kể cả khi máy chủ khởi động lại giữa chừng', async () => {
    const { secret } = await device.turnOn();
    const attempt = (index: number) =>
      loginTo(context, { code: WRONG }, { address: `10.9.${index}.1` });
    for (let index = 0; index < 5; index++) {
      await attempt(index).expect(403);
      context.advance(3 * 60 * MINUTE);
      if (index === 1) expect(await alerts()).not.toContain('wrong_codes');
    }
    expect(await alerts()).toContain('wrong_codes');
    context.advance(-3 * 60 * MINUTE);
    await loginTo(context, { code: codeOf(context, secret) }).expect(429);
  });

  test('mã thiết bị quen của kẻ đã tự đăng xuất cũng bị quên khi bật 2 lớp', async () => {
    const thief = await loginTo(context).expect(200);
    const cookie = cookiesOf(thief);
    await request(context.app)
      .post('/api/auth/logout')
      .set({ Origin: ORIGIN, Cookie: cookie })
      .expect(204);
    await device.turnOn();
    expect(context.repositories.knownDevices.devices).toEqual([]);
  });

  test('hai cửa sổ cùng bật thì chỉ một cái thành công, mã dự phòng của nó dùng được', async () => {
    const setups = await Promise.all(
      [1, 2].map(async () => {
        const { body } = (await device.call('post', '/account/two-factor/setup')) as {
          body: unknown;
        };
        return dataOf(twoFactorSetupSchema).parse(body).data.secret;
      }),
    );
    const responses = await Promise.all(
      setups.map((secret) =>
        device.call('post', '/account/two-factor/enable', {
          password: PASSWORD,
          secret,
          code: codeOf(context, secret),
        }),
      ),
    );
    const enabled = responses.filter(({ status: code }) => code === 200);
    expect(enabled).toHaveLength(1);
    const { recoveryCodes } = (enabled[0]?.body as { data: { recoveryCodes: string[] } }).data;
    await loginTo(context, { code: recoveryCodes[0] ?? '' }).expect(200);
  });

  test('đúng mật khẩu mà không qua được lớp hai thì có ghi nhật ký, máy quen thì không', async () => {
    await device.turnOn();
    const count = () => actions().filter((action) => action === 'second_step_failed').length;
    const cookie = cookiesOf(await device.refresh().expect(200));
    await loginTo(context, {}, { cookie }).expect(401);
    expect(count()).toBe(0);
    await loginTo(context).expect(401);
    await loginTo(context, { code: WRONG }).expect(403);
    expect(count()).toBe(2);
  });
});

describe('tắt và tạo lại mã dự phòng', () => {
  test('tắt cần đủ hai lớp, tắt xong thì chỉ cần mật khẩu, và có cảnh báo', async () => {
    const { secret } = await device.turnOn();
    const disable = (code: string) =>
      device.call('post', '/account/two-factor/disable', { password: PASSWORD, code });
    await disable(WRONG).expect(403);
    await disable(codeOf(context, secret)).expect(204);
    await loginTo(context).expect(200);
    expect(await alerts()).toContain('two_factor_off');
    expect(actions()).toContain('two_factor_disable');
    await disable(WRONG).expect(409);
  });

  test('tạo mã dự phòng mới thì mã cũ hết dùng được', async () => {
    const { secret, recoveryCodes } = await device.turnOn();
    const input = { password: PASSWORD, code: codeOf(context, secret) };
    const response = await device
      .call('post', '/account/two-factor/recovery-codes', input)
      .expect(200);
    const { recoveryCodes: fresh } = (response.body as { data: { recoveryCodes: string[] } }).data;
    expect(fresh).toHaveLength(10);
    await loginTo(context, { code: recoveryCodes[0] ?? '' }).expect(403);
    await loginTo(context, { code: fresh[0] ?? '' }).expect(200);
  });

  test('lệnh trên máy có dự án tắt được khi mất hết, và mở khóa luôn', async () => {
    await device.turnOn();
    for (let index = 0; index < 6; index++) await loginTo(context, { code: WRONG });
    expect(await context.services.accounts.turnOffTwoFactor()).toBe(true);
    await loginTo(context).expect(200);
    expect(await context.services.accounts.turnOffTwoFactor()).toBe(false);
  });

  test('đặt lại mật khẩu bằng lệnh không tắt 2 lớp', async () => {
    await device.turnOn();
    await context.services.accounts.resetPassword('mat khau hoan toan moi');
    const response = await loginTo(context, { password: 'mat khau hoan toan moi' }).expect(401);
    expect(errorOf(response).code).toBe('TWO_FACTOR_REQUIRED');
  });
});

test('khóa, mã và bản rõ của mã dự phòng không nằm trong database, nhật ký hay log', async () => {
  const { secret, recoveryCodes, code } = await device.turnOn();
  await loginTo(context, { code: recoveryCodes[0] ?? '' }).expect(200);
  await loginTo(context, { code: '987654' }).expect(403);
  const { admins, auditLogs, securityAlerts } = context.repositories;
  const written = JSON.stringify([
    admins.admin,
    auditLogs.entries,
    securityAlerts.alerts,
    context.mailSender.attempts,
    context.logs.text(),
  ]);
  const plain = recoveryCodes.flatMap((text) => [text, text.replace('-', '')]);
  for (const value of [secret, code, '987654', ...plain]) expect(written).not.toContain(value);
});
