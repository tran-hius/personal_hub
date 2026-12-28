import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { fromBase32, toBase32 } from './base32.ts';

/** Các con số mặc định của RFC 6238, vì nhiều ứng dụng xác thực bỏ qua khi khai báo số khác. */
const STEP_MS = 30_000;
const SECRET_BYTES = 20;
const MODULUS = 1_000_000;
/** Nhận cả mã ngay trước và ngay sau, để đồng hồ điện thoại lệch chút ít vẫn vào được. */
const OFFSETS = [0, -1, 1];

export const createSecret = () => toBase32(randomBytes(SECRET_BYTES));

export function codeAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac('sha1', fromBase32(secret)).update(counter).digest();
  const offset = digest.readUInt8(digest.length - 1) & 0xf;
  const number = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(number % MODULUS).padStart(6, '0');
}

/** Số thứ tự của khoảng 30 giây ứng với mã này, để nơi gọi nhớ mà không nhận lại lần nữa. */
export function matchingStep(secret: string, code: string, now: Date): number | null {
  const current = Math.floor(now.getTime() / STEP_MS);
  const sent = Buffer.from(code);
  const matches = OFFSETS.map((offset) => current + offset).filter((step) => {
    const expected = Buffer.from(codeAt(secret, step));
    return sent.length === expected.length && timingSafeEqual(sent, expected);
  });
  return matches[0] ?? null;
}
