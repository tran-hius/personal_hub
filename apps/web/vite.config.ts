import { reactRouter } from '@react-router/dev/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const API_URL = 'http://127.0.0.1:3000';

export default defineConfig({
  plugins: [tailwindcss(), reactRouter()],
  // Khi phát triển, web và API vẫn chung một địa chỉ như lúc chạy thật, nên cookie đăng nhập hoạt động.
  // Bản tạo sẵn nằm trong `build/`, không phải mã nguồn, nên có thay đổi cũng không tải lại trang.
  server: { proxy: { '/api': API_URL }, watch: { ignored: ['**/build/**'] } },
  // Không nhúng font vào CSS, vì chính sách bảo mật của trang chặn font dạng `data:`.
  build: { assetsInlineLimit: 0 },
});
