import { Router, type RequestHandler } from 'express';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { clientKey } from '../utils/client-key.ts';
import { FixedWindowCounter } from '../utils/fixed-window-counter.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
/** Đủ cho mọi người đọc thật, và chặn việc dùng hàng triệu địa chỉ để làm cạn bộ nhớ. */
const MAX_CLIENTS = 50_000;

/** Số lần gọi của một địa chỉ mạng, theo mục 6 của docs/API_CONTRACT.md. */
const LIMITS = [
  { path: '/api/health', limit: 120, windowMs: MINUTE_MS },
  { path: '/api/public', limit: 120, windowMs: MINUTE_MS },
  // Mỗi lần trả lời là toàn bộ nội dung của website, chỉ lúc tạo trang mới cần.
  { path: '/api/public/snapshot', limit: 30, windowMs: MINUTE_MS },
  { path: '/api/auth/login', limit: 10, windowMs: MINUTE_MS },
  { path: '/api/auth/refresh', limit: 30, windowMs: MINUTE_MS },
  { path: '/api/auth/logout', limit: 30, windowMs: MINUTE_MS },
  { path: '/api/admin', limit: 300, windowMs: MINUTE_MS },
  { path: '/api/admin/media/signature', limit: 30, windowMs: MINUTE_MS },
  { path: '/api/admin/assistant/messages', limit: 30, windowMs: MINUTE_MS },
  // Mỗi lần thử khóa là một lần gọi tới dịch vụ AI.
  { path: '/api/admin/assistant/settings/accounts', limit: 20, windowMs: MINUTE_MS },
  { path: '/api/internal/cleanup', limit: 6, windowMs: HOUR_MS },
];

/** Đếm trong bộ nhớ, vì chỉ có một máy chủ. Khởi động lại thì đếm lại, nên không dùng cho việc chống dò mật khẩu. */
function limitCalls(limit: number, windowMs: number, clock: Clock): RequestHandler {
  const counter = new FixedWindowCounter(windowMs, MAX_CLIENTS);
  return (req, _res, next) => {
    const { count, resetInMs } = counter.hit(clientKey(req.ip), clock());
    if (count > limit) {
      throw new AppError('RATE_LIMITED', { retryAfterSeconds: Math.ceil(resetInMs / 1000) });
    }
    next();
  };
}

export function rateLimits(clock: Clock): Router {
  const router = Router();
  for (const { path, limit, windowMs } of LIMITS)
    router.use(path, limitCalls(limit, windowMs, clock));
  return router;
}
