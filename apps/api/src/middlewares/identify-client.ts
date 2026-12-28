import type { RequestHandler, Response } from 'express';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { ClientIpHeader } from '../types/client-ip-header.ts';
import { clientKey, UNKNOWN_CLIENT } from '../utils/client-key.ts';

/** Khóa để đếm số lần gọi của người này. Là thông tin riêng, không được ghi ra log. */
export const networkOf = (res: Response) => res.locals.network as string;

/** Khóa để giới hạn số lần gọi: của thiết bị nếu máy chủ từng cấp mã cho nó, không thì của địa chỉ mạng. */
export const callerOf = (res: Response) =>
  (res.locals.device as string | undefined) ?? networkOf(res);

/**
 * Cho thiết bị của chủ trang một bộ đếm riêng, để người lạ gọi dồn từ cùng một địa chỉ không chặn được nó.
 * `readSigned` phải tự nhận ra mã giả, nếu không người lạ đổi cookie liên tục là né được giới hạn.
 */
export function identifyDevice(
  cookie: string,
  readSigned: (token: string) => string | null,
): RequestHandler {
  return (req, res, next) => {
    const { [cookie]: token } = req.cookies as Record<string, unknown>;
    const device = typeof token === 'string' ? readSigned(token) : null;
    if (device !== null) res.locals.device = `device:${device}`;
    next();
  };
}

/**
 * Nơi duy nhất đọc địa chỉ người gọi. Có `header` thì chỉ tin header đó, thiếu hoặc sai dạng thì đếm chung
 * vào một khóa, không quay về địa chỉ của máy trung gian. Không có `header` thì theo `trust proxy` của Express.
 */
export function identifyClient(
  header: ClientIpHeader | null,
  events: SecurityEvents,
): RequestHandler {
  return (req, res, next) => {
    const network = clientKey(header === null ? req.ip : req.get(header));
    res.locals.network = network;
    // Nơi chạy máy chủ tự hỏi thăm sức khỏe từ bên trong, không qua Cloudflare, nên không có header là đúng.
    if (network === UNKNOWN_CLIENT && req.path !== '/api/health') events.note('unknown_address');
    next();
  };
}
