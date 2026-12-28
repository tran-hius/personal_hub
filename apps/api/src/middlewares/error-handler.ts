import { ERRORS, type AlertKind, type ErrorCode, type ErrorResponse } from '@personal-hub/shared';
import type { ErrorRequestHandler } from 'express';
import type { Logger } from '../interfaces/logger.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import { AppError } from '../utils/app-error.ts';
import { requestIdOf } from './request-context.ts';

const isAppError = (error: unknown): error is AppError => error instanceof AppError;

type RequestError = Error & { status: number; type?: unknown };

/**
 * Lỗi do bộ đọc body hoặc bộ tách đường dẫn của Express ném ra khi request bị hỏng.
 * Phải có mã 4xx do chính chúng gắn vào, để không nhầm với lỗi trong code của mình.
 */
function isRequestError(error: unknown): error is RequestError {
  if (!(error instanceof Error) || !('status' in error) || typeof error.status !== 'number')
    return false;
  const isClientError = error.status >= 400 && error.status < 500;
  return (
    isClientError && (error instanceof URIError || ('expose' in error && error.expose === true))
  );
}

function fromRequestError(error: RequestError): AppError {
  if (error.type === 'entity.too.large') return new AppError('PAYLOAD_TOO_LARGE');
  const field = error instanceof URIError ? 'path' : 'body';
  const issue = error.type === 'entity.parse.failed' ? 'INVALID_JSON' : 'INVALID_FORMAT';
  return new AppError('VALIDATION_FAILED', [{ field, issue }]);
}

function toAppError(error: unknown, requestId: string): AppError {
  if (isAppError(error)) return error;
  if (isRequestError(error)) return fromRequestError(error);
  return new AppError('INTERNAL_ERROR', { requestId });
}

const EVENTS: Partial<Record<ErrorCode, AlertKind>> = {
  INTERNAL_ERROR: 'server_errors',
  RATE_LIMITED: 'blocked_calls',
  TOO_MANY_ATTEMPTS: 'blocked_calls',
};
/** Chuyện đáng để ý phía sau một lỗi, nếu có. `path` phải viết thường, vì Express không phân biệt hoa thường. */
const eventBehind = (code: ErrorCode, path: string): AlertKind | undefined =>
  code === 'UNAUTHENTICATED' && path.startsWith('/api/admin') ? 'admin_probing' : EVENTS[code];

/** Nơi duy nhất đổi lỗi thành response. Phải đăng ký sau cùng. */
export function errorHandler(logger: Logger, events: SecurityEvents): ErrorRequestHandler {
  return (error: unknown, req, res, next) => {
    const requestId = requestIdOf(res);
    const { code, message, details } = toAppError(error, requestId);
    const { status } = ERRORS[code];

    const event = eventBehind(code, req.path.toLowerCase());
    if (event) events.note(event);
    if (status >= 500) logger.error({ requestId, code, err: error }, 'lỗi khi xử lý request');
    if (res.headersSent) {
      next(error);
      return;
    }

    if (details !== null && 'retryAfterSeconds' in details) {
      res.set('Retry-After', String(details.retryAfterSeconds));
    }
    // AppError đã buộc `details` đúng kiểu của `code`, chỉ là TypeScript không giữ được mối liên hệ này.
    const body = { error: { code, message, details } } as ErrorResponse;
    res.status(status).json(body);
  };
}
