import type { RequestHandler } from 'express';

/** Đủ lâu để trình duyệt không hỏi lại trước mỗi câu, và là mức tối đa Chrome chấp nhận. */
const PREFLIGHT_SECONDS = '7200';

/**
 * Cho trang web gọi thẳng API khi hai bên khác địa chỉ. Đi qua nơi đăng web thì API chỉ thấy địa chỉ của nơi đó,
 * nên đếm chung mọi người (ADR-055), và câu trả lời của trợ lý bị giữ tới khi xong (ADR-050).
 * Cookie chỉ được đi kèm từ đúng địa chỉ website, so nguyên chuỗi, không bao giờ trả lại địa chỉ người gọi tự khai.
 */
export function allowDirectCalls(webOrigin: string): RequestHandler {
  return (req, res, next) => {
    res.vary('Origin');
    if (req.get('Origin') !== webOrigin) {
      next();
      return;
    }
    res.set({
      'Access-Control-Allow-Origin': webOrigin,
      'Access-Control-Allow-Credentials': 'true',
    });
    if (req.method !== 'OPTIONS') {
      next();
      return;
    }
    res.set({
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': PREFLIGHT_SECONDS,
    });
    res.status(204).end();
  };
}
