import { Router, type RequestHandler } from 'express';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { FixedWindowCounter } from '../utils/fixed-window-counter.ts';
import { callerOf } from './identify-client.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
/** Đủ cho mọi người đọc thật, và chặn việc dùng hàng triệu địa chỉ để làm cạn bộ nhớ. */
const MAX_CLIENTS = 50_000;

type CallLimit = {
  path: string;
  windowMs: number;
  /** Số lần gọi của một địa chỉ mạng, hoặc của một thiết bị từng đăng nhập. */
  limit: number;
  /** Số lần gọi của mọi địa chỉ cộng lại, để nhiều máy cùng dồn vào cũng không làm API quá tải. */
  ceiling?: number;
};

/** Theo mục 6 của docs/API_CONTRACT.md. */
const LIMITS: CallLimit[] = [
  { path: '/api/health', limit: 120, windowMs: MINUTE_MS },
  { path: '/api/public', limit: 120, windowMs: MINUTE_MS },
  // Trang công khai là file tạo sẵn, nên chạm trần thì chỉ việc đếm lượt xem bị dừng.
  { path: '/api/public/articles', limit: 60, ceiling: 600, windowMs: MINUTE_MS },
  // Không có trần chung: người không có khóa mà làm đầy được thì không tạo lại trang được nữa.
  { path: '/api/public/snapshot', limit: 10, windowMs: MINUTE_MS },
  { path: '/api/auth/login', limit: 10, windowMs: MINUTE_MS },
  { path: '/api/auth/email-code', limit: 10, windowMs: MINUTE_MS },
  { path: '/api/auth/refresh', limit: 30, windowMs: MINUTE_MS },
  { path: '/api/auth/logout', limit: 30, windowMs: MINUTE_MS },
  { path: '/api/admin', limit: 300, windowMs: MINUTE_MS },
  { path: '/api/admin/media/signature', limit: 30, windowMs: MINUTE_MS },
  { path: '/api/admin/assistant/messages', limit: 30, windowMs: MINUTE_MS },
  { path: '/api/admin/assistant/rewrite', limit: 30, windowMs: MINUTE_MS },
  // Mỗi lần thử khóa là một lần gọi tới dịch vụ AI.
  { path: '/api/admin/assistant/settings/accounts', limit: 20, windowMs: MINUTE_MS },
  // Phần lớn các việc này phải so mật khẩu, tốn 19 MB mỗi lần.
  { path: '/api/admin/account', limit: 30, windowMs: MINUTE_MS },
  // Mỗi lần có thể là một email, mà dịch vụ email giới hạn số email mỗi ngày.
  { path: '/api/admin/security/alerts/test', limit: 5, windowMs: MINUTE_MS },
  { path: '/api/internal/cleanup', limit: 6, windowMs: HOUR_MS },
];

type LimitContext = { clock: Clock; events: SecurityEvents };

/** Đếm trong bộ nhớ, vì chỉ có một máy chủ. Khởi động lại thì đếm lại, nên không dùng cho việc chống dò mật khẩu. */
function limitCalls(
  { limit, ceiling = Infinity, windowMs }: CallLimit,
  { clock, events }: LimitContext,
): RequestHandler {
  const counter = new FixedWindowCounter(windowMs, MAX_CLIENTS);
  const total = new FixedWindowCounter(windowMs);
  const assertWithin = (
    { count, resetInMs }: { count: number; resetInMs: number },
    max: number,
  ) => {
    if (count > max)
      throw new AppError('RATE_LIMITED', { retryAfterSeconds: Math.ceil(resetInMs / 1000) });
  };
  return (_req, res, next) => {
    const now = clock();
    assertWithin(counter.hit(callerOf(res), now), limit);
    // Chỉ tính lượt chưa bị chặn, để một địa chỉ gọi dồn không dùng hết phần của mọi người.
    const all = total.hit('', now);
    if (all.count > ceiling) events.note('ceiling_reached');
    assertWithin(all, ceiling);
    next();
  };
}

export function rateLimits(context: LimitContext): Router {
  const router = Router();
  for (const limit of LIMITS) router.use(limit.path, limitCalls(limit, context));
  return router;
}
