import { randomUUID } from 'node:crypto';
import type { RequestHandler, Response } from 'express';
import type { Logger } from '../interfaces/logger.ts';

export const requestIdOf = (res: Response) => res.locals.requestId as string;

/**
 * Gắn mã tra cứu cho request và ghi một dòng log khi xong.
 * Không ghi phần query, body và địa chỉ mạng, vì là thông tin riêng.
 */
export function requestContext(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const requestId = randomUUID();
    const startedAt = performance.now();
    const { method, path } = req;

    res.locals.requestId = requestId;
    res.set('X-Request-Id', requestId);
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
