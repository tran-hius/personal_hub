import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { AppError } from '../utils/app-error.ts';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** API dọn dùng khóa riêng, không dùng token của chủ trang. Chưa cấu hình khóa thì không ai gọi được. */
export function requireCleanupKey(cleanupKey: string | null): RequestHandler {
  return (req, _res, next) => {
    const sent = req.get('X-Cleanup-Key') ?? '';
    // So bản băm trong thời gian cố định, để thời gian trả lời không cho biết đúng tới ký tự nào.
    if (cleanupKey === null || !timingSafeEqual(digest(sent), digest(cleanupKey)))
      throw new AppError('UNAUTHENTICATED');
    next();
  };
}
