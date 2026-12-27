import { Observable } from '../../services/observable.ts';

/** Trang đang mở có phần chưa lưu hay không. Đăng xuất không phải là chuyển trang nên phải hỏi riêng. */
export const unsavedWork = new Observable(false);
