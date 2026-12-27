import type { ErrorCode, ErrorDetails, ErrorResponse } from '@personal-hub/shared';

type AnyError = ErrorResponse['error'];

/** Lỗi API đã trả lời theo đúng hợp đồng. Xử lý theo `code`, còn `message` chỉ để hiện cho người dùng. */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly code: ErrorCode;
  readonly details: AnyError['details'];

  constructor({ code, message, details }: AnyError) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

/** Trả về `details` đúng kiểu khi lỗi đúng là `code`, ngược lại là `null`. */
export function detailsOf<C extends ErrorCode>(error: unknown, code: C): ErrorDetails<C> | null {
  if (!isApiError(error, code)) return null;
  return error.details as ErrorDetails<C>;
}

export const isApiError = (error: unknown, code: ErrorCode): error is ApiError =>
  error instanceof ApiError && error.code === code;

export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';
