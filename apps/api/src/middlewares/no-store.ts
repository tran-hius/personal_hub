import type { RequestHandler } from 'express';

/** Trình duyệt và máy chủ trung gian không được giữ lại response riêng tư hoặc thay đổi liên tục. */
export const noStore: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
};
