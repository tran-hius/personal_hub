import { expect, test } from 'vitest';
import {
  changePasswordSchema,
  enableTwoFactorSchema,
  loginSchema,
  secondFactorSchema,
} from '../../src/index.ts';

test.each([
  ['123456', '123456'],
  [' 123 456 ', '123456'],
  ['abcde-fgh23', 'ABCDEFGH23'],
  ['ABCDEFGH23', 'ABCDEFGH23'],
  ['abcde fgh23', 'ABCDEFGH23'],
])('mã gõ theo nhiều kiểu được đưa về một dạng: "%s"', (typed, code) => {
  expect(secondFactorSchema.parse(typed)).toBe(code);
});

test.each([
  '',
  '12345',
  '1234567',
  'abcde-fgh2',
  'abcde-fgh10',
  '１２３４５６',
  { $ne: null },
  null,
])('từ chối mã %j', (code) => {
  expect(secondFactorSchema.safeParse(code).success).toBe(false);
});

test('đăng nhập không bắt buộc có mã', () => {
  const credentials = { username: 'hieu', password: 'x' };
  expect(loginSchema.parse(credentials)).toEqual(credentials);
  expect(loginSchema.parse({ ...credentials, code: '123 456' })).toEqual({
    ...credentials,
    code: '123456',
  });
});

test('bật 2 lớp chỉ nhận mã 6 số và khóa đúng dạng', () => {
  const input = { password: 'x', secret: 'A'.repeat(32), code: '123456' };
  expect(enableTwoFactorSchema.safeParse(input).success).toBe(true);
  for (const change of [
    { code: 'ABCDEFGH23' },
    { secret: 'A'.repeat(31) },
    { secret: '1'.repeat(32) },
  ])
    expect(enableTwoFactorSchema.safeParse({ ...input, ...change }).success).toBe(false);
});

test('mật khẩu mới phải từ 12 ký tự và khác mật khẩu cũ', () => {
  const currentPassword = 'mat khau cu day';
  const isValid = (newPassword: string) =>
    changePasswordSchema.safeParse({ currentPassword, newPassword }).success;
  expect(isValid('mat khau moi')).toBe(true);
  expect(isValid('mat khau mo')).toBe(false);
  expect(isValid('x'.repeat(129))).toBe(false);
  expect(isValid(currentPassword)).toBe(false);
});
