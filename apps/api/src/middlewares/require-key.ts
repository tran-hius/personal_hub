import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { AppError } from '../utils/app-error.ts';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Dành cho máy móc gọi tới, không dùng token của chủ trang. Chưa cấu hình khóa thì không ai gọi được. */
export function requireKey(header: string, key: string | null): RequestHandler {
  return (req, _res, next) => {
    const sent = req.get(header) ?? '';
    // So bản băm trong thời gian cố định, để thời gian trả lời không cho biết đúng tới ký tự nào.
    if (key === null || !timingSafeEqual(digest(sent), digest(key)))
      throw new AppError('UNAUTHENTICATED');
    next();
  };
}
