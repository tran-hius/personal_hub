import type { RequestHandler } from 'express';

/** Đủ lâu để trình duyệt không hỏi lại trước mỗi câu, và là mức tối đa Chrome chấp nhận. */
const PREFLIGHT_SECONDS = '7200';

/**
 * Cho trang web gọi thẳng API khi hai bên khác địa chỉ. Chỉ dùng cho câu trả lời của trợ lý,
 * vì nơi đăng web giữ câu trả lời chuyển tiếp tới khi xong mới gửi (ADR-050).
 * Không cho kèm cookie, nên người gọi vẫn phải có access token.
 */
export function allowDirectCalls(webOrigin: string): RequestHandler {
  return (req, res, next) => {
    res.vary('Origin');
    if (req.get('Origin') !== webOrigin) {
      next();
      return;
    }
    res.set('Access-Control-Allow-Origin', webOrigin);
    if (req.method !== 'OPTIONS') {
      next();
      return;
    }
    res.set({
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': PREFLIGHT_SECONDS,
    });
    res.status(204).end();
  };
}
