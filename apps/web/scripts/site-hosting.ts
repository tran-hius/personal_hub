/**
 * Cách nơi đăng web phải trả lời. `render.yaml` ở gốc dự án khai báo đúng các quy tắc này cho Render,
 * và có test so hai nơi với nhau. Lý do của từng dòng nằm ở mục 7.4 của docs/ARCHITECTURE.md.
 */
const contentSecurityPolicy = (apiOrigin: string) =>
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https://res.cloudinary.com data:",
    "font-src 'self'",
    // Trợ lý viết bài gọi thẳng API, xem ADR-050.
    `connect-src 'self' https://api.cloudinary.com ${apiOrigin}`,
    'frame-src https://www.youtube-nocookie.com',
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

export const siteHeaders = (apiOrigin: string): Record<string, string> => ({
  'Content-Security-Policy': contentSecurityPolicy(apiOrigin),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000',
});

/** Tên các file này có mã băm của nội dung, nên trình duyệt giữ mãi được. */
export const ASSETS = { path: '/assets/*', cacheControl: 'public, max-age=31536000, immutable' };

/** Trang quản trị là một ứng dụng, mọi đường dẫn của nó dùng chung một file. */
export const ADMIN_PAGE = '/__spa-fallback.html';
export const ADMIN_PATHS = ['/admin', '/admin/*'];
