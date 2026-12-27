import type { RequestHandler } from 'express';
import { AppError } from '../utils/app-error.ts';

/**
 * Chặn trang khác lợi dụng cookie đăng nhập (CSRF). Trình duyệt luôn tự ghi header `Origin`
 * cho request POST và trang web không sửa được nó.
 */
export function requireOrigin(webOrigin: string): RequestHandler {
  return (req, _res, next) => {
    if (req.get('Origin') !== webOrigin) throw new AppError('ORIGIN_NOT_ALLOWED');
    next();
  };
}
