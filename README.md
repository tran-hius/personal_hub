# HieuTran.in

Website cá nhân để viết và đăng bài bằng Markdown. Người đọc xem các trang đã tạo sẵn thành HTML, chủ trang viết bài ở `/admin`.

## Cần có trên máy

| Công cụ        | Phiên bản                                 |
| -------------- | ----------------------------------------- |
| Node.js        | 24.7 trở lên                              |
| pnpm           | 11.1.3 trở lên                            |
| Docker Desktop | Bản có Docker Compose v2 trở lên, đang mở |

## Cài đặt trên Windows

Mở PowerShell tại thư mục dự án rồi chạy từng dòng:

```powershell
pnpm install
Copy-Item .env.example .env
node -p "require('node:crypto').randomBytes(48).toString('base64url')"
```

Lệnh cuối in ra một chuỗi ngẫu nhiên. Dán nó vào sau `ACCESS_TOKEN_SECRET=` trong file `.env`, rồi chạy tiếp:

```powershell
pnpm db:up
pnpm test:db
pnpm account:create
pnpm dev
```

- `pnpm db:up` chạy MongoDB trong Docker và đợi tới khi dùng được. Lần đầu cần tải image nên sẽ lâu hơn.
- `pnpm test:db` thử với MongoDB thật: transaction, index và kiểm tra kết nối.
- `pnpm account:create` tạo tài khoản chủ trang. Chỉ tạo được một lần, mật khẩu cần từ 12 ký tự.
- `pnpm dev` mở web ở <http://localhost:5173>, trang quản trị ở <http://localhost:5173/admin> và API ở <http://127.0.0.1:3000>. Thử <http://127.0.0.1:3000/api/health>, thấy `"database":"up"` là đúng. Nhấn `Ctrl+C` để dừng.

File `.env` chứa thông tin riêng và không được đưa lên Git.

Các biến sau trong `.env.example` để trống được:

- `BACKUP_DIR`: cần khi chạy `pnpm db:backup`.
- `CLOUDINARY_URL`: cần khi muốn tải ảnh lên.
- `GEMINI_API_KEY`: không bắt buộc. Khóa của trợ lý viết bài nhập được ngay ở trang **AI writer**.
- `DEPLOY_HOOK_URL`: cần khi website đã lên mạng, để trang công khai tự cập nhật.
- `CLEANUP_KEY`: cần khi đặt lịch dọn thùng rác từ bên ngoài.

## Chạy hằng ngày

Bấm đúp vào `chay-website.cmd`, hoặc gõ `pnpm start`. File này tự làm lần lượt: mở Docker Desktop nếu chưa mở, cài thư viện, bật MongoDB, chạy `pnpm test:db` và `pnpm check`, chạy website rồi mở trình duyệt.

- Code không đổi từ lần kiểm tra đạt gần nhất thì bước kiểm tra được bỏ qua, nên các lần sau mở nhanh. Muốn kiểm tra lại thì gõ `pnpm start --kiem-tra`.
- Có lỗi thì dừng ngay ở bước đó. Chi tiết nằm trong `chay-website.log`.
- Nhấn `Ctrl+C` trong cửa sổ đó để tắt website.

## Các lệnh

| Lệnh                          | Việc làm                                            |
| ----------------------------- | --------------------------------------------------- |
| `pnpm dev`                    | Chạy web và API, tự cập nhật khi sửa code           |
| `pnpm build`                  | Build cả dự án                                      |
| `pnpm lint`                   | Tìm lỗi và kiểm tra quy tắc import giữa các tầng    |
| `pnpm quality`                | Báo cáo file, class, hàm phức tạp bất thường        |
| `pnpm format`                 | Tự định dạng code                                   |
| `pnpm format:check`           | Kiểm tra định dạng, không sửa file                  |
| `pnpm typecheck`              | Kiểm tra kiểu TypeScript                            |
| `pnpm test`                   | Chạy test không cần database                        |
| `pnpm check`                  | Chạy tất cả các bước kiểm tra ở trên và build       |
| `pnpm account:create`         | Tạo tài khoản chủ trang                             |
| `pnpm account:reset-password` | Đặt lại mật khẩu, mọi thiết bị phải đăng nhập lại   |
| `pnpm db:up`                  | Bật MongoDB                                         |
| `pnpm db:down`                | Tắt MongoDB, **dữ liệu vẫn còn** cho lần bật sau    |
| `pnpm test:db`                | Test cần MongoDB, dùng database tạm rồi tự xóa      |
| `pnpm packaged:up`            | Chạy API từ bản đóng gói, giống hệt bản lên mạng    |
| `pnpm packaged:down`          | Tắt bản đóng gói và MongoDB, dữ liệu vẫn còn        |
| `pnpm preview`                | Tạo sẵn website từ API đang chạy rồi mở ở cổng 5173 |
| `pnpm check:online`           | Kiểm tra website sau khi đăng lên mạng              |
| `pnpm db:backup`              | Sao lưu nội dung vào `BACKUP_DIR`                   |
| `pnpm db:restore <file>`      | Thay nội dung đang có bằng một bản sao lưu          |

Bốn lệnh `account:create`, `account:reset-password`, `db:backup`, `db:restore` có thêm bản đuôi `:online`. Bản đó đọc file `.env.online` và làm việc với database trên mạng.

Đưa website lên mạng, sao lưu và vận hành: xem [docs/OPERATIONS.md](docs/OPERATIONS.md).

## Cấu trúc

```text
apps/web          trang công khai và trang quản trị (React, Vite, React Router)
apps/web/scripts  tạo sẵn website và chạy thử bản đó
apps/api          backend (Node.js, Express)
packages/shared   code dùng chung cho web và api
packages/config   cấu hình TypeScript và ESLint
render.yaml       khai báo hai dịch vụ trên Render
.github/workflows kiểm tra mỗi lần đẩy code, và lịch dọn thùng rác mỗi ngày
```

Quy tắc import giữa các tầng của `apps/api` nằm ở `packages/config/eslint/layers.js`. Import sai tầng thì `pnpm lint` báo lỗi.

## Khi gặp lỗi

- **`failed to connect to the docker API`**: Docker Desktop chưa mở. Mở lên, đợi chạy xong rồi thử lại.
- **`port is already allocated` ở cổng 27017**: có MongoDB khác đang chạy trên máy. Tắt nó đi rồi chạy lại `pnpm db:up`.
- **`node: ../../.env: not found`**: chưa tạo file `.env`, xem phần cài đặt.
- **`không khởi động được` kèm `ECONNREFUSED 127.0.0.1:27017`**: MongoDB chưa bật. Chạy `pnpm db:up` rồi thử lại.
- **`Chưa gọi được API ở cổng 3000`**: API chưa chạy xong. Đợi vài giây rồi tải lại trang.
- **`Biến môi trường chưa đúng`**: sửa các biến được liệt kê trong `.env`, so với `.env.example`.
- **`pnpm db:up` không thành công**: xem lý do bằng `docker compose logs mongodb`.
