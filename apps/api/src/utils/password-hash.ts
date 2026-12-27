import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

type Cost = { memory: number; passes: number; parallelism: number };

const deriveKey = promisify(argon2);
/** Mức tối thiểu OWASP khuyên dùng: 19 MiB, 2 lượt. */
const COST: Cost = { memory: 19_456, passes: 2, parallelism: 1 };
const SALT_BYTES = 16;
const KEY_BYTES = 32;
/** Dạng chuẩn PHC. Tham số nằm ngay trong chuỗi, nên đổi COST sau này không làm hỏng mật khẩu cũ. */
const PHC = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

const encode = (bytes: Buffer) => bytes.toString('base64').replace(/=+$/, '');

function derive(
  password: string,
  options: Cost & { nonce: Buffer; tagLength: number },
): Promise<Buffer> {
  // Chuẩn hóa vì cùng một chữ tiếng Việt có dấu, mỗi bàn phím có thể gửi một chuỗi byte khác nhau.
  return deriveKey('argon2id', { message: password.normalize('NFC'), ...options });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await derive(password, { nonce: salt, tagLength: KEY_BYTES, ...COST });
  const { memory, passes, parallelism } = COST;
  return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${encode(salt)}$${encode(key)}`;
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  const [, memory, passes, parallelism, salt, key] = PHC.exec(passwordHash) ?? [];
  if (!salt || !key) throw new Error('Chuỗi băm mật khẩu không đúng dạng');

  const expected = Buffer.from(key, 'base64');
  const actual = await derive(password, {
    nonce: Buffer.from(salt, 'base64'),
    tagLength: expected.length,
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
  });
  return timingSafeEqual(actual, expected);
}
