# OPEN QUESTIONS: Các điểm cần quyết định

Cập nhật: 28/12/2026. Tám câu hỏi đợt đầu đã có câu trả lời.

## 1. Đang chờ bạn

| Mã | Nội dung | Cần trước |
|---|---|---|
| Cloudinary | Tạo tài khoản miễn phí rồi thử tải một ảnh thật. Phần ảnh mới chạy với bản giả | Khi đưa lên mạng |
| Tài khoản | Tạo GitHub, Render, Atlas theo [OPERATIONS](OPERATIONS.md) | Khi đưa lên mạng |
| ADR-052 | Menu điện thoại theo Staggered Menu, chạy bằng CSS thay cho GSAP | Khi xem trên điện thoại |
| ADR-053 | Ánh sáng ấm và đom đóm đi theo chuột, tự viết, tắt trên điện thoại | Khi xem trên máy của bạn |
| SECURITY_PLAN | Bạn nói làm đi tối 28/12. Đợt 1 đã viết. Câu 2, 3, 4 ở mục 10 của [SECURITY_PLAN](SECURITY_PLAN.md) hỏi lại khi tới đợt 2 và 3 | Trước đợt 2 và 3 |
| ADR-055 | Thêm `api.hieutrann.id.vn`, có thể tốn 0,25 USD mỗi tháng. Code đã sẵn, chưa thêm thì web chạy như cũ | Để đếm riêng từng người |
| ADR-057 | Bật thử đăng nhập 2 lớp, xem đổi mật khẩu thì đăng xuất các máy khác có đúng ý bạn không | Khi đã đưa lên web |
| ADR-056 | Có nhận email báo động qua Resend không. Không có thì vẫn báo trong trang quản trị | Khi muốn nhận email |
| ADR-050 | Câu hỏi gửi trợ lý gọi thẳng API thay vì đi qua website. Đã làm và thử trên máy, cần xác nhận trên Render thật | Khi đưa lên mạng |

## 2. Đã trả lời ngày 27/12/2026

| Mã | Câu hỏi | Quyết định |
|---|---|---|
| OQ-01 | HieuTran.in là tên hiển thị hay tên miền? | Tên hiển thị, chưa mua tên miền |
| OQ-02 | Gỡ bài rồi đăng lại thì ngày đăng có đổi không? | Giữ ngày đăng lần đầu |
| OQ-03 | Lưu bài đang đăng có cập nhật ngay cho người đọc không? | Có, sau khi trang công khai tạo lại |
| OQ-04 | Chủ đề có phân cấp không? | Không, một cấp và tự sắp thứ tự |
| OQ-05 | Đếm số lần đăng nhập sai theo gì? | Theo địa chỉ mạng |
| OQ-06 | Giữ nhật ký bao lâu? | Một năm, có tên bài, không có nội dung |
| OQ-07 | Mã nguồn riêng tư hay công khai? | Riêng tư. Lúc đầu chọn công khai, tối 27/12/2026 bạn đổi lại |
| OQ-10 | Có kèm giấy phép không? | Không cần, vì repo riêng tư |
| OQ-08 | Sao lưu bằng cách nào? | Lệnh chạy trên máy bạn, lưu vào ổ D |
| OQ-09 | Chọn hướng giao diện nào? | Hướng riêng của bạn: đơn giản kiểu bài báo, ít màu, dùng shadcn, tham khảo [trang này](https://nhatanh.ai/skill-cho-claude/) (ADR-039). Thay cho ba hướng A, B, C. Sau đó bạn đổi cả website sang kiểu dashboard xanh đêm theo ảnh bạn gửi |
| OQ-14 | Lấy chức năng nào từ dự án the-margin? | Chín chức năng: thanh công cụ và file `.md`, kiểm tra trước khi đăng, lịch sử phiên bản, lượt xem, kho ảnh, nhật ký và phiên đăng nhập, Ctrl+K, tìm kiếm, chuỗi bài |
| OQ-15 | Cài bản gốc của React Bits hay tự viết lại? | Cài bản gốc, kèm ba thư viện. Xem ADR-048 |
| OQ-11 | Thêm `@testing-library/dom` và `jsdom` để test giao diện? | Có |
| OQ-13 | Trang giới thiệu có cần chống ghi đè không? | Có, giống bài viết |
| OQ-12 | Có giới hạn số dòng nhật ký "đăng nhập sai" không? | Tối đa 20 dòng mỗi giờ. Các sự kiện khác vẫn ghi đủ |

OQ-02 đến OQ-06 được duyệt theo đề xuất. ADR-017 (tạo sẵn trang) và ADR-018 (Render) được duyệt cùng ngày, khi bạn duyệt toàn bộ phần còn lại.

Hợp đồng API 1.1 (mục 8), 1.2 (mục 9) và dữ liệu 1.2, 1.3 (mục 10, 11) cũng đã duyệt ngày 27/12/2026.

## 3. Thư viện đã duyệt thêm

Bạn đã duyệt theo đề xuất. Thư viện nào không có ở đây, trong ADR-014 đến ADR-030 hoặc ADR-035 thì phải hỏi bạn trước.

| Thư viện | Dùng để | Thuộc |
|---|---|---|
| Vitest | Chạy unit test và integration test | ADR-021 |
| Supertest | Gọi thử API | ADR-021 |
| Testing Library | Thử component React | ADR-021 |
| Playwright | Thử cả luồng trên trình duyệt | ADR-021 |
| ESLint, eslint-plugin-boundaries, Prettier | Kiểm tra lỗi, quy tắc giữa các tầng, định dạng | ADR-021 |
| Pino | Log của backend | ADR-021 |
| unified, remark-parse, remark-gfm, remark-math | Phân tích bài ở `packages/shared`, dùng chung cho backend và web | ADR-030, ADR-035 |
| cookie-parser | Đọc cookie refresh token | ADR-035 |
| helmet | Header bảo mật cho API | ADR-035 |
| shadcn: radix-ui, class-variance-authority, clsx, tailwind-merge, lucide-react | Thành phần giao diện: nút, hộp thoại, menu, tab | ADR-039 |
| recharts, react-is (gói đi kèm bắt buộc) | Biểu đồ của shadcn trong trang quản trị | ADR-040 |
| motion, @hugeicons/react, @hugeicons/core-free-icons | Prompt Bar và Count Up của React Bits | ADR-048 |
| @fontsource-variable/source-serif-4, @fontsource/be-vietnam-pro | Phông chữ đặt sẵn trong website | ADR-039 |
| @testing-library/dom, jsdom | Chạy test giao diện | OQ-11 |
| @codemirror/lang-markdown | Tô màu Markdown khi viết | ADR-035 |
| @tailwindcss/vite | Chạy Tailwind trong Vite | ADR-035 |
| @react-router/dev | Tạo sẵn trang công khai | ADR-035 |

Các gói kiểu dữ liệu TypeScript (`@types/...`) đi kèm thư viện đã duyệt sẽ được liệt kê trong phiếu của từng task.

## 4. Công cụ trên máy bạn

| Công cụ | Phiên bản | Ghi chú |
|---|---|---|
| Windows 10 Pro | 64-bit | |
| Node.js | 24.12.0 | Có sẵn Argon2 |
| pnpm | 11.1.3 | |
| Git | 2.52.0 | |
| Docker, Compose | 29.4.0, 5.1.1 | Docker Desktop chưa bật lúc kiểm tra |
| Turborepo | 2.9.14 | |
| TypeScript, mongosh | Chưa cài toàn cục | Không cần: TypeScript cài trong dự án, mongosh có sẵn trong MongoDB Docker |

## 5. Đã trả lời trước đó

| Câu hỏi | Trả lời | Ghi ở |
|---|---|---|
| Database | MongoDB | ADR-004 |
| Tên website | HieuTran.in | PRODUCT_SPEC |
| Dự án, giới thiệu, video | Theo đề xuất | ADR-006, ADR-024 |
| Sắp xếp | Theo đề xuất | ADR-025 |
| Trích dẫn | Theo đề xuất | ADR-026 |
| Phạm vi giới hạn 5 lần | Theo đề xuất | ADR-027 |
| Link bài có đổi khi sửa tiêu đề không | "Cứ làm theo ý bạn", tức là không đổi | BR-10 |
| Dùng gì khi Node.js không có sẵn Argon2 | Gói `argon2`, có ghi trong lựa chọn bạn đã bấm | ADR-022 |
| Xóa hẳn nhiều bài | Theo đề xuất, chưa làm | ADR-028 |
| Framework, driver, validation, Markdown, CSS, dữ liệu, bảo mật | Bạn chọn từng cái | ADR-014, 015, 016, 020, 022, 030 |
