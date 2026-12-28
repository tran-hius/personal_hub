const originFrom = (value: unknown) => (typeof value === 'string' ? value : '');

/**
 * Địa chỉ thật của API, do script tạo trang đặt. Lúc phát triển thì để trống, web và API chung địa chỉ.
 * Câu trả lời đi về từng phần luôn dùng địa chỉ này, vì đi qua website thì bị giữ lại tới khi xong.
 */
export const DIRECT_API = originFrom(import.meta.env.VITE_API_ORIGIN);

/** `api.trang.vn` là con của `trang.vn`. Khác giao thức hay chỉ giống phần đuôi chữ thì không tính. */
function isUnder(api: string, site: string): boolean {
  if (!URL.canParse(api) || !URL.canParse(site)) return false;
  const [inner, outer] = [new URL(api), new URL(site)];
  return inner.protocol === outer.protocol && inner.hostname.endsWith(`.${outer.hostname}`);
}

/**
 * Nơi nhận mọi việc còn lại. API nằm dưới tên miền của website thì gọi thẳng, để nó thấy địa chỉ thật của
 * từng người và đếm riêng (ADR-055). Ở tên miền khác thì phải đi qua website, vì trình duyệt chặn cookie đăng nhập.
 */
export const API_ORIGIN = isUnder(DIRECT_API, originFrom(import.meta.env.VITE_SITE_ORIGIN))
  ? DIRECT_API
  : '';
