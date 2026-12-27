import { randomUUID } from 'node:crypto';
import type { RequestHandler, Response } from 'express';
import type { Logger } from '../interfaces/logger.ts';

export const requestIdOf = (res: Response) => res.locals.requestId as string;

/**
 * Gắn mã tra cứu cho request và ghi một dòng log khi xong.
 * Không ghi phần query và body, vì có thể chứa thông tin riêng. Địa chỉ mạng chỉ hiện ở mức debug,
 * dùng để đo `TRUST_PROXY_HOPS` lúc mới lên mạng (docs/OPERATIONS.md).
 */
export function requestContext(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const requestId = randomUUID();
    const startedAt = performance.now();
    const { method, path } = req;

    res.locals.requestId = requestId;
    res.set('X-Request-Id', requestId);
    const forwardedFor = req.get('X-Forwarded-For') ?? null;
    const cloudflareIp = req.get('CF-Connecting-IP') ?? null;
    const route = { requestId, path, forwardedFor, cloudflareIp, countedAs: req.ip };
    logger.debug(route, 'đường đi của request');
    res.once('close', () => {
      const durationMs = Math.round(performance.now() - startedAt);
      logger.info(
        {
          requestId,
          method,
          path,
          status: res.statusCode,
          durationMs,
          completed: res.writableFinished,
        },
        'request',
      );
    });
    next();
  };
}
