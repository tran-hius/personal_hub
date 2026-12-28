# IMPLEMENTATION PLAN: Kế hoạch triển khai

- Phiên bản: 1.6, ngày 27/12/2026
- Trạng thái: **đã duyệt ngày 27/12/2026**
- Yêu cầu: [PRODUCT_SPEC](PRODUCT_SPEC.md). Kiến trúc: [ARCHITECTURE](ARCHITECTURE.md). Câu hỏi mở: [OPEN_QUESTIONS](OPEN_QUESTIONS.md)

## 1. Giai đoạn

Hết mỗi giai đoạn mình báo cáo và **dừng lại chờ bạn duyệt**.

**Ưu tiên backend:** làm xong M1, M2, M3 rồi mới tới giao diện (M4, M5). Ba hướng giao diện của T-21 được thay bằng hướng bạn chọn khi bắt đầu M4: dashboard xanh đêm, dùng shadcn (ADR-039).

| Giai đoạn | Kết quả bạn kiểm tra được |
|---|---|
| M0 Chuẩn bị | Kết luận về cách tạo và nơi đăng trang; khung dự án chạy được trên máy |
| M1 Nền backend | Hợp đồng API thành schema, API trả lời, kết nối MongoDB, báo lỗi đúng dạng |
| M2 Bảo mật | Đăng nhập, giới hạn 5 lần, kiểm tra lại mật khẩu, nhật ký |
| M3 Nội dung | Bài, chủ đề, nguồn, ảnh, thùng rác hoạt động qua API |
| M4 Trang quản trị | Viết và quản lý bài bằng giao diện. M4b thêm bảy chức năng lấy từ dự án the-margin |
| M5 Trang công khai | Người đọc xem bài |
| M6 Đăng lên mạng | Website có link thật |

## 2. Danh sách task

**Cách chạy M0:** T-01, nhóm T-02 đến T-04, và T-21 làm song song, mỗi phần một sub-agent. T-02 không chờ T-01 vì cấu trúc thư mục không phụ thuộc vào kết quả thử. T-01 thử trên máy trước, phần chỉ kiểm chứng được trên Render cần bạn tạo tài khoản GitHub và Render, và phải xong trước khi đăng lên mạng (T-37). T-10 không phải chờ nữa: số lớp chuyển tiếp là biến môi trường `TRUST_PROXY_HOPS`, đo xong thì điền vào.

### M0 Chuẩn bị

| Mã | Mục tiêu | Phụ thuộc | Yêu cầu | Đạt khi |
|---|---|---|---|---|
| T-01 | Làm thử việc tạo sẵn trang, chuyển tiếp `/api`, yêu cầu tạo lại. Dữ liệu giả, bản thử sẽ bỏ đi | Không | NFR-03, NFR-09 | Có số đo và kết luận cho ADR-017, ADR-018. Trả lời được: cookie, body và địa chỉ mạng có đi qua lớp chuyển tiếp không, mã 404 có thật không, Content Security Policy có làm hỏng trang không |
| T-02 | Tạo khung monorepo | Không | | Một lệnh build được cả dự án |
| T-03 | TypeScript strict, lint, format, quy tắc giữa các tầng, test | T-02 | NFR-10 | Import sai tầng thì lint báo lỗi |
| T-04 | Docker Compose cho MongoDB dạng replica set, file mẫu biến môi trường | T-02 | | Chạy được một transaction thử |

### M1 Nền backend

| Mã | Mục tiêu | Phụ thuộc | Yêu cầu | Đạt khi |
|---|---|---|---|---|
| T-05 | Biến môi trường, log có che trường nhạy cảm | T-03 | NFR-07 | Thiếu biến thì dừng và nói rõ thiếu gì; mật khẩu thử không xuất hiện trong log |
| T-06 | Kết nối MongoDB, index, transaction, health | T-04, T-05 | | Tạo đúng index trong DATABASE_DESIGN |
| T-38 | Viết [hợp đồng API](API_CONTRACT.md) thành schema Zod trong `packages/shared` | T-03 | NFR-05 | Mọi kiểu ở mục 5 và mọi mã lỗi ở mục 3 của hợp đồng có schema và test, gồm dữ liệu sai bị từ chối |
| T-07 | Xử lý lỗi tập trung, middleware validation | T-05, T-38 | NFR-05 | Dữ liệu sai nhận 400 đúng dạng chung |

### M2 Bảo mật

| Mã | Mục tiêu | Phụ thuộc | Yêu cầu | Đạt khi |
|---|---|---|---|---|
| T-08 | Lệnh tạo tài khoản, đặt lại mật khẩu | T-06 | FR-39 | Tạo lần hai bị từ chối, mật khẩu lưu dạng băm |
| T-09 | Đăng nhập, gia hạn, đăng xuất, kiểm tra token | T-07, T-08 | FR-38, FR-39, NFR-04 | AC-20, AC-21, AC-25 |
| T-10 | Dịch vụ kiểm tra mật khẩu, giới hạn 5 lần, giới hạn số lần gọi API, header bảo mật bằng `helmet` | T-09 | BR-07, BR-08, NFR-11 | Phần đếm lượt của AC-19, gồm 100 yêu cầu cùng lúc; AC-31 |
| T-11 | Nhật ký | T-09 | FR-41 | Ghi được sự kiện đăng nhập, không chứa mật khẩu |
| T-12 | Review bảo mật M2 | T-10, T-11 | | Không còn lỗi nghiêm trọng chưa xử lý |

### M3 Nội dung

| Mã | Mục tiêu | Phụ thuộc | Yêu cầu | Đạt khi |
|---|---|---|---|---|
| T-13 | API chủ đề | T-12 | FR-32 | Tạo, đổi tên, sắp thứ tự, xóa chủ đề trống |
| T-14 | API bài viết và dự án: nháp, slug, chống ghi đè | T-13 | FR-08, FR-09, FR-11, FR-15, FR-33 | AC-04, AC-07 qua API; tạo được nhiều nháp chưa có tiêu đề |
| T-15 | Phân tích Markdown dùng chung: trích dẫn, YouTube, ảnh | T-03 | FR-24 đến FR-30, BR-12 | Nhận đúng và bỏ qua khối code, test cả link giả |
| T-16 | Đăng, gỡ, ghim, sắp xếp, thiết lập | T-14, T-15 | FR-10, FR-12, FR-13, FR-28, FR-40, BR-14 | AC-28 qua API; slug và ngày đăng giữ nguyên khi đăng lại |
| T-17 | Ảnh Cloudinary | T-14 | FR-14 | AC-08 qua API |
| T-18 | Thùng rác, khôi phục, xóa hẳn | T-16, T-17 | FR-34, FR-35, FR-37 | AC-15, AC-16, AC-18, AC-29 qua API |
| T-19 | Dọn tự động và xóa ảnh | T-18 | FR-36, BR-13 | AC-17, AC-24 |
| T-20 | API công khai, yêu cầu tạo lại trang | T-16, T-18 | BR-02, FR-42 | AC-01, AC-02, AC-03, AC-05, AC-06, AC-26 qua API |

### M4 Trang quản trị

| Mã | Mục tiêu | Phụ thuộc | Yêu cầu | Đạt khi |
|---|---|---|---|---|
| T-21 | Hai đến ba hướng giao diện, kèm lý do và trang tham khảo | Không | NFR-01, NFR-02 | Bạn đã chọn hướng riêng: kiểu bài báo (ADR-039) |
| T-22 | Khung trang quản trị, đăng nhập, tự gia hạn | T-09, T-21 | FR-38 | AC-20 trên giao diện |
| T-23 | Bộ hiển thị Markdown | T-15, T-21 | FR-16 đến FR-20, FR-26, FR-27, FR-30, FR-31, NFR-06 | AC-09, AC-10, AC-12, AC-13, AC-14 |
| T-24 | Trình soạn bài | T-14, T-22, T-23 | FR-21 đến FR-23, FR-15 | AC-07, AC-11 trên giao diện |
| T-25 | Quản lý nguồn, chèn trích dẫn, tải ảnh | T-17, T-24 | FR-24, FR-25, FR-14 | Viết trọn một bài có nguồn và ảnh |
| T-26 | Danh sách bài, đăng, ghim, chủ đề | T-16, T-24 | FR-10, FR-12, FR-32, FR-33 | AC-01, AC-04 trên giao diện |
| T-27 | Thùng rác và hộp xác nhận xóa hẳn | T-18, T-26 | FR-34, FR-35, FR-37 | AC-15, AC-18, AC-19 trên giao diện |
| T-28 | Thiết lập, giới thiệu, trạng thái trang công khai | T-20, T-22, T-23 | FR-40, FR-42 | AC-26 trên giao diện |

### M4b Bổ sung từ dự án the-margin

| Mã | Mục tiêu | Phụ thuộc | Yêu cầu | Đạt khi |
|---|---|---|---|---|
| T-39 | Giao diện dashboard xanh đêm, trang tổng quan, bảng lệnh Ctrl+K | T-26, T-28 | NFR-01, NFR-02, FR-49 | AC-37 trên trang quản trị |
| T-40 | Lịch sử bài | T-24 | FR-43 | AC-32 |
| T-41 | Đếm và xem lượt xem | T-20, T-39 | FR-46 | AC-34 qua API |
| T-42 | Kho ảnh | T-25 | FR-47 | AC-35 |
| T-43 | Nhật ký và thiết bị đang đăng nhập | T-22 | FR-48, FR-41 | AC-36 |
| T-44 | Thanh công cụ, file `.md`, kiểm tra trước khi đăng | T-24, T-25 | FR-44, FR-45 | AC-33 |
| T-48 | Trợ lý viết bài nổi trên mọi trang | T-39, T-44 | FR-54 | AC-40 |
| T-49 | Trang AI writer: khóa, model, kỹ năng | T-48 | FR-55 | AC-41 |
| T-50 | Thêm Claude, quản lý plugin | T-49 | FR-55, FR-56 | AC-41, AC-42 |
| T-51 | Ô chat kiểu Prompt Bar | T-48, T-50 | FR-57 | AC-43 |
| T-52 | Ánh sáng ấm và đom đóm đi theo chuột | T-29, T-31 | FR-59 | AC-44 |
| T-53 đến T-56, T-61 | Bảo mật đợt 1, chi tiết ở [SECURITY_PLAN](SECURITY_PLAN.md) mục 7 | T-10 | BR-08 | AC-45 |

### M5 Trang công khai

| Mã | Mục tiêu | Phụ thuộc | Yêu cầu | Đạt khi |
|---|---|---|---|---|
| T-29 | Trang chủ, danh sách bài, dự án, giới thiệu | T-20, T-23 | FR-01, FR-02, FR-05, FR-06 | AC-01, AC-02, AC-22 |
| T-30 | Trang đọc bài, gửi lượt xem | T-29, T-41 | FR-03, FR-07, FR-46 | Đủ trường, có nguồn và video; AC-27; AC-34 trên trình duyệt |
| T-31 | Trang chủ đề | T-29 | FR-04 | AC-03 |
| T-45 | Tìm kiếm bài | T-29 | FR-50 | AC-37 trên trang công khai |
| T-46 | Chuỗi bài: quản lý, trang chuỗi, link bài trước và sau | T-30, T-39 | FR-51 | AC-38 |
| T-47 | Trang đọc bài và các khối riêng của bài | T-30 | FR-52, FR-53 | AC-39 |
| T-32 | Tạo sẵn trang, thẻ chia sẻ, sitemap, trang 404 | T-01, T-30, T-31, T-41, T-45, T-46 | NFR-03, NFR-06, NFR-09 | Kiểm tra được NFR-03; AC-06 và AC-30 trên bản đăng thử |
| T-33 | Rà soát điện thoại và khả năng tiếp cận | T-28, T-32 | NFR-01, NFR-02 | Kiểm tra được NFR-01, NFR-02 |

### M6 Đăng lên mạng

| Mã | Mục tiêu | Phụ thuộc | Yêu cầu | Đạt khi |
|---|---|---|---|---|
| T-34 | Đóng gói `api` bằng Docker | T-19, T-20 | | Test tích hợp đạt với bản đóng gói |
| T-35 | Review bảo mật toàn hệ thống | T-27, T-33, T-34, T-40, T-42, T-43, T-44, T-49 | NFR-04 đến NFR-07, NFR-11 | Không còn lỗi nghiêm trọng; AC-12, AC-23, AC-25 đạt |
| T-36 | Chạy thử trọn luồng trên trình duyệt | T-35 | | Ba luồng ở mục 7 của PRODUCT_SPEC đạt. **Toàn bộ AC đạt trên bản đóng gói** |
| T-37 | Đăng lên mạng, lịch dọn, sao lưu, hướng dẫn vận hành | T-36 | NFR-08 | Đạt bộ kiểm tra trên link thật ở mục 4; khôi phục thử được một bản sao lưu; có hướng dẫn đặt lại mật khẩu từ máy bạn, vì máy chủ miễn phí không có chỗ chạy lệnh |

Tài khoản Atlas, Cloudinary, GitHub, Render do **bạn tự tạo**. Khóa bí mật bạn tự điền, không gửi qua chat.

## 3. Thứ tự ưu tiên

1. **Rủi ro trước:** T-01 có thể thay đổi cách làm trang công khai.
2. **Bảo mật trước nội dung:** M2 được review xong mới có API ghi bài.
3. **Xóa làm kỹ:** T-18, T-19 là nơi lỗi gây mất dữ liệu thật.
4. **Hợp đồng trước code:** T-38 xong mới viết API đầu tiên. Mỗi API có test kiểm tra response đúng schema.
5. **Backend trước giao diện:** M4 chỉ bắt đầu khi M3 được duyệt.

## 4. Chiến lược kiểm thử

Tiêu chí nghiệm thu đã viết sẵn ở PRODUCT_SPEC. Mỗi task viết test trước rồi mới viết code.

| Loại | Phạm vi |
|---|---|
| Unit test | Entity, service, quy tắc Zod, slug, phân tích Markdown |
| Integration và API test | Từ request tới MongoDB trong Docker, gồm transaction |
| Hợp đồng API | Request sai bị từ chối, response của mọi API khớp schema |
| Component test | Trình soạn bài, danh sách nguồn, hộp xác nhận xóa |
| Đăng nhập và phân quyền | AC-20, AC-21, AC-25 |
| Bảo mật Markdown | Bộ mẫu tấn công ở AC-12, chạy lại mỗi khi nâng cấp thư viện hiển thị |
| Thùng rác | Dùng đồng hồ giả lập, không chờ 48 giờ thật. Thử ngay trước, đúng lúc và sau mốc hết hạn |
| Kiểm tra lại mật khẩu | AC-18, AC-19, gồm nhiều yêu cầu cùng lúc |
| Dọn tự động | AC-17, AC-24, gồm khôi phục và dọn chạy cùng lúc |
| Trọn luồng | Ba luồng chính trên trình duyệt thật |
| Trên bản đóng gói | `pnpm packaged:up` chạy API từ image, `pnpm preview` chạy trang tạo sẵn với đúng header và quy tắc của nơi đăng web |
| Trên link thật | AC-01, AC-06, AC-08, AC-14, AC-15, AC-18, AC-20, AC-30. Các tình huống cần giả lập giờ, giả lập lỗi hoặc nội dung tấn công chỉ chạy trên bản đóng gói |

## 5. Định nghĩa hoàn thành

- [ ] Đạt tiêu chí ở cột "Đạt khi", kèm kết quả chạy thật.
- [ ] Test, lint, kiểm tra kiểu đều đạt.
- [ ] Đúng [API_CONTRACT](API_CONTRACT.md). Cần đổi hợp đồng thì phải được duyệt trước.
- [ ] Đúng [CODE_RULES](CODE_RULES.md), kèm báo cáo chất lượng ở mục 5 của tài liệu đó.
- [ ] Đã qua reviewer độc lập, không vượt phạm vi task.
- [ ] Không có khóa bí mật trong mã nguồn.
- [ ] Không có thư viện ngoài danh sách đã duyệt.
- [ ] `PROGRESS.md` đã cập nhật.

Trước khi làm, mỗi task có phiếu: Objective, Scope, Implementation Approach, Files Affected, Dependencies, Acceptance Criteria, Test Results, Quality Report.

## 6. Rủi ro

| Rủi ro | Khả năng | Ảnh hưởng | Cách xử lý |
|---|---|---|---|
| Xóa nhầm bài đang dùng | Thấp | Rất cao | Điều kiện nằm trong câu lệnh xóa (BR-16), AC-29, sao lưu theo OQ-08 |
| Mất dữ liệu trên Atlas khi chưa có sao lưu | Thấp | Rất cao | Lệnh sao lưu vào ổ D, không đăng bài thật khi chưa thử khôi phục |
| Tạo sẵn trang không chạy tốt với nơi đăng miễn phí | Trung bình | Cao | T-01 thử trước khi dựng dự án |
| Bài vừa gỡ còn hiện do tạo lại trang lỗi | Trung bình | Cao | Cảnh báo ở trang quản trị, tự thử lại |
| Lỗ hổng ở thư viện hiển thị, nhất là Mermaid | Trung bình | Cao | Nhiều lớp bảo vệ, cập nhật định kỳ, bộ test AC-12 |
| Hết phút build miễn phí | Trung bình | Trung bình | Gộp các lần tạo lại trang, theo dõi mức dùng |
| Cookie bị chặn do khác tên miền | Thấp | Cao | Chung tên miền qua chuyển tiếp `/api`, thử ở T-01 |
| Đếm sai địa chỉ mạng khi đi qua lớp chuyển tiếp | Trung bình | Trung bình | Kiểm tra ở T-01, cấu hình đúng lớp tin cậy trong Express |
| Dịch vụ miễn phí đổi hạn mức | Trung bình | Trung bình | Cloudinary nằm sau interface, API đóng gói bằng Docker |
| Mermaid, KaTeX làm trang nặng | Trung bình | Trung bình | Chỉ tải khi bài cần |
| Lộ khóa bí mật qua mã nguồn | Trung bình | Rất cao | Chặn `.env` khỏi Git, quét khóa trước khi đưa code lên, lộ thì đổi khóa ngay |
| Phạm vi phình to | Trung bình | Trung bình | Yêu cầu mới phải được duyệt và cập nhật PRODUCT_SPEC trước |
