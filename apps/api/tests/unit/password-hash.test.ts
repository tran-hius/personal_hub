import { expect, test } from 'vitest';
import { hashPassword, verifyPassword } from '../../src/utils/password-hash.ts';

test('đúng mật khẩu thì khớp, sai thì không, và hai lần băm cho kết quả khác nhau', async () => {
  const [first, second] = await Promise.all([hashPassword('mật khẩu'), hashPassword('mật khẩu')]);
  expect(first).not.toBe(second);
  expect(await verifyPassword('mật khẩu', first)).toBe(true);
  expect(await verifyPassword('mật khẩu ', first)).toBe(false);
});

test('cùng một chữ có dấu gõ theo hai cách vẫn khớp', async () => {
  const hash = await hashPassword('m\u1eadt kh\u1ea9u'); // dựng sẵn
  expect(await verifyPassword('ma\u0323\u0302t kha\u0302\u0309u', hash)).toBe(true); // tổ hợp
});

test('kiểm tra theo tham số ghi trong chuỗi băm, để đổi tham số sau này không làm hỏng mật khẩu cũ', async () => {
  // Kết quả của argon2id với m=8, t=1, p=1, salt = 16 byte 0x01, do thư viện argon2-cffi của Python tính ra.
  expect(await verifyPassword('password', KNOWN_HASH)).toBe(true);
});

test('chuỗi băm hỏng là lỗi, không phải mật khẩu sai', async () => {
  await expect(verifyPassword('x', 'hỏng')).rejects.toThrow();
});

const KNOWN_HASH =
  '$argon2id$v=19$m=8,t=1,p=1$AQEBAQEBAQEBAQEBAQEBAQ$VdvOxTan6ocsvlKN+723d+/S0Tp8jqRRM9D1hoTKH+c';
