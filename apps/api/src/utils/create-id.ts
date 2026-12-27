import { randomBytes } from 'node:crypto';

/** Mã cùng dạng với ObjectId của MongoDB: 4 byte thời gian rồi 8 byte ngẫu nhiên, nên mã mới luôn đứng sau. */
export function createId(now: Date): string {
  const seconds = Math.floor(now.getTime() / 1000);
  return seconds.toString(16).padStart(8, '0') + randomBytes(8).toString('hex');
}
