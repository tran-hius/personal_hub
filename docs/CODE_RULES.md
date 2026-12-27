# CODE RULES: Quy tắc viết code

- Phiên bản: 1.0, ngày 27/12/2026
- Áp dụng cho mọi code trong `apps/` và `packages/`, cho cả người và agent
- Quyết định gốc: ADR-037 trong [DECISIONS](DECISIONS.md)

## 1. Nguyên tắc

| Nguyên tắc | Trong dự án này nghĩa là |
|---|---|
| Mỗi class một trách nhiệm (SRP) | Mô tả được việc của class trong một câu không có chữ "và". Một service lo một nghiệp vụ |
| Mở rộng, không sửa chỗ đang chạy (OCP) | Thêm loại bài hay kiểu sắp xếp bằng cách thêm một mục, không thêm `if` ở nhiều nơi |
| Thay thế được (LSP) | Repository giả trong test hoạt động đúng như hợp đồng ở `interfaces/`, kể cả trường hợp không tìm thấy |
| Interface nhỏ (ISP) | Service chỉ nhận interface có những hàm nó thật sự dùng |
| Phụ thuộc vào hợp đồng (DIP) | Service nhận interface qua constructor, không tự `new` repository hay gọi thẳng MongoDB, Cloudinary |
| Không lặp lại (DRY) | Mỗi quy tắc nghiệp vụ và mỗi kiểu dữ liệu API có đúng một nơi định nghĩa. Hai đoạn code giống nhau nhưng thay đổi vì lý do khác nhau thì không gộp |
| Đơn giản (KISS) | Không tạo abstraction khi mới có một chỗ dùng, trừ ranh giới với database và dịch vụ ngoài |
| Tách phần việc | Controller chỉ lo HTTP, service lo nghiệp vụ, repository lo truy vấn, component chỉ lo hiển thị |

## 2. Chia module

- Backend giữ các tầng đã chốt. Trong mỗi tầng, file đặt tên theo nghiệp vụ, ví dụ `services/article.service.ts`, `services/trash.service.ts`.
- Không có file gom chung kiểu `helpers.ts`, `common.ts`, `utils.ts`. Tên file phải nói được nó làm gì.
- Phần dùng lại ở hai nơi trở lên mới đưa lên `utils/`, `components/` hoặc `packages/shared`.
- Component dùng lại nhận dữ liệu qua props, không tự gọi API.

## 3. Ngưỡng

| Đo | Cảnh báo khi quá | Chặn khi quá |
|---|---|---|
| Số dòng một file (không tính dòng trống và chú thích) | 200 | 300 |
| Số dòng một hàm | 40 | 60 |
| Số dòng một React component | 100 | 150 |
| Độ phức tạp của hàm (số nhánh `if`, `switch`, `&&`...) | 8 | 12 |
| Số tầng lồng nhau | 3 | 4 |
| Số tham số của hàm | 3 | 4 |
| Số phụ thuộc trong constructor | 5 | 7 |
| Số thành viên của class | 10 | 15 |
| Số class trong một file | 1 | 1 |

- **Cảnh báo:** `pnpm quality` liệt kê, người review phải xem và trả lời có cần tách không.
- **Chặn:** `pnpm lint` và `pnpm check` báo lỗi, task chưa được coi là xong.
- File test không tính. Con số chỉnh ở một nơi: `packages/config/eslint/quality.js`.

Ngưỡng là dấu hiệu, không phải mục tiêu. Class 9 thành viên vẫn sai nếu nó làm hai việc. Không cắt một hàm rõ ràng thành nhiều mảnh khó đọc chỉ để qua ngưỡng.

**Ngoại lệ:** muốn dùng `eslint-disable` phải ghi lý do ngay tại chỗ và được bạn duyệt. `pnpm quality` vẫn hiện các chỗ này.

**Mã chép từ nơi khác:** `apps/web/src/components/ui/` là mã gốc của shadcn nên không đo ngưỡng, để dễ cập nhật theo bản mới. Phần ghép riêng cho dự án nằm ở `apps/web/src/components/` và vẫn bị đo.

## 4. Những dấu hiệu máy không đo được

Người review phải tự kiểm tra các điểm sau ở mỗi task:

- [ ] Class hoặc component có quá một lý do để thay đổi không?
- [ ] Controller hay component có chứa quy tắc nghiệp vụ không?
- [ ] Có quy tắc nào được viết ở hai nơi không? Dự án chưa có công cụ tìm code trùng.
- [ ] Hai file trong cùng một tầng có import vòng nhau không? Lint chỉ chặn vòng giữa các tầng.
- [ ] Service có biết tới Express, MongoDB hay mã trạng thái HTTP không?
- [ ] Có abstraction nào chỉ có một chỗ dùng và không nằm ở ranh giới bên ngoài không?
- [ ] API trả về có đúng [API_CONTRACT](API_CONTRACT.md) không?

## 5. Báo cáo sau mỗi task

Mỗi task kết thúc bằng một bảng, kể cả khi không có vấn đề:

```text
Báo cáo chất lượng T-xx
- pnpm quality: số cảnh báo, so với trước task
- Trách nhiệm quá rộng: file, class hoặc component, đang làm những việc gì
- Phức tạp bất thường: file, con số, ngưỡng
- Trùng lặp hoặc sai tầng: chỗ nào
- Đề xuất: tách thế nào, ảnh hưởng file nào, rủi ro
```

## 6. Khi có vi phạm

| Trường hợp | Cách xử lý |
|---|---|
| Vi phạm do chính task đang làm gây ra | Sửa ngay trong task đó |
| Vi phạm có sẵn, nằm ngoài phạm vi task | Báo cáo kèm đề xuất, **chờ bạn duyệt** rồi mới refactor |
| Refactor làm đổi API, cấu trúc thư mục hoặc dữ liệu | Luôn cần bạn duyệt trước |

Mọi refactor phải giữ nguyên hành vi: test cũ đạt trước và sau, và không trộn thêm tính năng mới vào cùng một lần sửa.
