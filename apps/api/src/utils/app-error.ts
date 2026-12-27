import type { ErrorCode, ErrorDetails } from '@personal-hub/shared';
import { ERROR_MESSAGES } from './error-messages.ts';

/** Mã có `details` thì bắt buộc truyền, mã không có thì không được truyền. */
type DetailsArgument<C extends ErrorCode> =
  ErrorDetails<C> extends null ? [] : [details: ErrorDetails<C>];

/** Lỗi đã lường trước. Service chỉ ném `code`, việc đổi sang HTTP nằm ở `error-handler`. */
export class AppError<C extends ErrorCode = ErrorCode> extends Error {
  override readonly name = 'AppError';
  readonly code: C;
  readonly details: ErrorDetails<C> | null;

  constructor(code: C, ...[details]: DetailsArgument<C>) {
    super(ERROR_MESSAGES[code]);
    this.code = code;
    this.details = details ?? null;
  }
}
