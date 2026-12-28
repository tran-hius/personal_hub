import { expect, test } from 'vitest';
import { newPasswordSchema } from '@personal-hub/shared';
import { newUsernameSchema } from '../../src/validates/account.ts';
import { PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';

test('chỉ tạo được một tài khoản, mật khẩu lưu dạng băm', async () => {
  const { services, repositories } = createTestApp();
  expect(await services.accounts.create({ username: USERNAME, password: PASSWORD })).toBe(true);
  expect(await services.accounts.create({ username: 'khac', password: PASSWORD })).toBe(false);

  expect(repositories.admins.admin?.username).toBe(USERNAME);
  expect(repositories.admins.admin?.passwordHash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  expect(repositories.admins.admin?.passwordHash).not.toContain(PASSWORD);
});

test('đặt lại mật khẩu khi chưa có tài khoản thì báo không làm được', async () => {
  expect(await createTestApp().services.accounts.resetPassword(PASSWORD)).toBe(false);
});

test('hai lệnh tạo tài khoản chạy cùng lúc: đúng một lệnh thành công, lệnh kia không báo lỗi lạ', async () => {
  const { accounts } = createTestApp().services;
  const create = () => accounts.create({ username: USERNAME, password: PASSWORD });
  expect((await Promise.all([create(), create()])).sort()).toEqual([false, true]);
});

test.each([
  ['mật khẩu ngắn hơn 12 ký tự', newPasswordSchema, 'a'.repeat(11)],
  ['mật khẩu dài hơn 128 ký tự', newPasswordSchema, 'a'.repeat(129)],
  ['tên trống', newUsernameSchema, '  '],
  ['tên quá 50 ký tự', newUsernameSchema, 'a'.repeat(51)],
])('từ chối %s', (_name, schema, value) => {
  expect(schema.safeParse(value).success).toBe(false);
});

test('mật khẩu 12 ký tự được nhận', () => {
  expect(newPasswordSchema.safeParse('a'.repeat(12)).success).toBe(true);
});
