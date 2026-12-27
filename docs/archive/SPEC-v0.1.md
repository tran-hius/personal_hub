# SPEC: Đặc tả yêu cầu phần mềm

- Dự án: personal-hub (tên thư mục, chưa phải tên hiển thị của website)
- Phiên bản: 0.1, ngày 27/12/2026
- Trạng thái: **chờ product owner duyệt**
- Tài liệu liên quan: [ARCHITECTURE](ARCHITECTURE.md), [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md), [DECISIONS](DECISIONS.md), [PROGRESS](PROGRESS.md)

Quy ước: mã `Y1` đến `Y8` là các đề xuất yêu cầu bạn đã duyệt trong trao đổi. Nội dung nào chưa được duyệt đều nằm ở mục 13.

## 1. Project Overview (Tổng quan)

Website cá nhân của một sinh viên đang học AI và tập làm mọi thứ với AI. Website có ba việc: giới thiệu đôi chút về chủ trang, chia sẻ kiến thức, và lưu lại các dự án, video đã làm.

Website gồm hai phần:

- **Trang công khai:** ai cũng xem được, không cần đăng nhập.
- **Trang quản trị:** chỉ chủ trang đăng nhập được để quản lý nội dung.

## 2. Problem Statement (Vấn đề)

Chủ trang chưa có một nơi của riêng mình để gom kiến thức, dự án và video lại, trình bày cho người khác xem và hiểu được. Website này không nhằm chứng minh năng lực hay xin việc.

## 3. Project Objectives (Mục tiêu)

| Mã | Mục tiêu |
|---|---|
| O1 | Người xem hiểu được nội dung chủ trang chia sẻ |
| O2 | Ai có link cũng xem được |
| O3 | Dự án và video được lưu ở một nơi, dễ tìm lại |
| O4 | Chủ trang tự thêm và sửa nội dung mà không cần sửa code |
| O5 | Vận hành bằng các dịch vụ miễn phí |

## 4. Target Users (Người dùng)

| Vai trò | Mô tả | Quyền |
|---|---|---|
| Người xem | Bất kỳ ai, kể cả người chưa biết về AI | Xem nội dung đã đăng |
| Chủ trang | Một người duy nhất | Đăng nhập, quản lý toàn bộ nội dung |

## 5. Functional Requirements (Yêu cầu chức năng)

### Trang công khai

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| FR-01 | Trang chủ dẫn tới các phần kiến thức, dự án, video và giới thiệu | Y1 |
| FR-02 | Danh sách bài viết đã đăng và trang đọc từng bài | Y1, Y3 |
| FR-03 | Danh sách dự án đã đăng và trang xem từng dự án | Y1, Y4 |
| FR-04 | Danh sách video đã đăng, xem được ngay trong trang qua trình phát YouTube | Y1, Y5 |
| FR-05 | Trang giới thiệu về chủ trang | Y1 |

### Trang quản trị

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| FR-06 | Đăng nhập, tự gia hạn phiên, đăng xuất | Y7 |
| FR-07 | Thêm, sửa, xóa bài viết: tiêu đề, tóm tắt, ảnh bìa, nội dung, chủ đề | Y2, Y3 |
| FR-08 | Thêm, sửa, xóa dự án: là gì, làm thế nào, học được gì, ảnh, link, video liên quan | Y2, Y4 |
| FR-09 | Thêm, sửa, xóa video: link YouTube, tiêu đề, mô tả ngắn, dự án liên quan (không bắt buộc) | Y2, Y5 |
| FR-10 | Sửa phần giới thiệu | Y2 |
| FR-11 | Chuyển nội dung giữa hai trạng thái nháp và đã đăng | Y6 |
| FR-12 | Tải ảnh lên Cloudinary để dùng trong nội dung | Đã xác nhận |

### Vận hành

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| FR-13 | Tạo tài khoản chủ trang một lần bằng lệnh | Y7 |
| FR-14 | Đặt lại mật khẩu bằng lệnh | Y7 |

## 6. Non-functional Requirements (Yêu cầu phi chức năng)

| Mã | Yêu cầu | Cách kiểm tra |
|---|---|---|
| NFR-01 | Dễ đọc trên điện thoại | Không phải cuộn ngang ở màn hình rộng 360px |
| NFR-02 | Gửi link lên mạng xã hội hiện đúng tiêu đề và ảnh của trang đó | Mở mã HTML của link khi tắt JavaScript, thấy đúng thẻ tiêu đề và ảnh |
| NFR-03 | Giới hạn số lần đăng nhập sai | Vượt giới hạn thì bị từ chối tạm thời, kể cả khi nhập đúng |
| NFR-04 | Mọi thao tác ghi dữ liệu đều cần đăng nhập | Gọi API ghi không có token thì nhận lỗi 401 |
| NFR-05 | Dữ liệu đầu vào luôn được kiểm tra ở backend | Dữ liệu sai nhận lỗi 400, không ghi vào database |
| NFR-06 | Không để khóa bí mật trong mã nguồn | Khóa chỉ nằm trong biến môi trường |
| NFR-07 | Chi phí dịch vụ hằng tháng là 0 đồng, không tính tên miền riêng | Đối chiếu gói đang dùng của từng dịch vụ |
| NFR-08 | TypeScript strict mode, có lint, format và test | Chạy lệnh kiểm tra chung không có lỗi |

## 7. Business Rules (Quy tắc nghiệp vụ)

| Mã | Quy tắc |
|---|---|
| BR-01 | Hệ thống chỉ có một tài khoản. Không có trang đăng ký |
| BR-02 | Người xem chỉ thấy nội dung ở trạng thái đã đăng |
| BR-03 | Video chỉ được thêm bằng link YouTube, không tải file video lên |
| BR-04 | Ảnh chỉ lưu trên Cloudinary, database chỉ lưu thông tin tham chiếu tới ảnh |
| BR-05 | Một video có thể gắn với một dự án hoặc đứng riêng |

## 8. User Flows (Luồng sử dụng)

**Người xem đọc bài**

1. Mở link trang chủ hoặc link bài viết.
2. Chọn bài trong danh sách.
3. Đọc bài, xem ảnh.

**Người xem tìm hiểu một dự án**

1. Mở danh sách dự án và chọn một dự án.
2. Đọc ba phần: là gì, làm thế nào, học được gì.
3. Phát video liên quan ngay trong trang, nếu có.

**Chủ trang đăng bài**

1. Đăng nhập vào trang quản trị.
2. Tạo bài mới, nhập nội dung, tải ảnh bìa. Bài được lưu ở trạng thái nháp.
3. Xem lại rồi chuyển sang đã đăng.
4. Bài xuất hiện trên trang công khai.

**Chủ trang thêm video**

1. Dán link YouTube. Hệ thống từ chối nếu link không hợp lệ.
2. Nhập tiêu đề, mô tả ngắn, chọn dự án liên quan nếu có.
3. Lưu nháp hoặc đăng.

## 9. MVP Scope (Phạm vi bản đầu)

Toàn bộ FR-01 đến FR-14 và NFR-01 đến NFR-08.

## 10. Out of Scope (Ngoài phạm vi)

Để lại cho bản sau: bình luận, lượt thích, đăng ký thành viên, tìm kiếm, tiếng Anh, thống kê lượt xem.

## 11. Acceptance Criteria (Tiêu chí nghiệm thu)

| Mã | Yêu cầu | Đạt khi |
|---|---|---|
| AC-01 | FR-01 | Từ trang chủ đi tới được cả bốn phần |
| AC-02 | FR-02, FR-03 | Mở link trực tiếp của một bài hoặc dự án đã đăng thấy đúng nội dung |
| AC-03 | FR-04 | Video phát được mà không rời trang |
| AC-04 | FR-05, FR-10 | Sửa phần giới thiệu ở trang quản trị thì trang công khai thay đổi theo |
| AC-05 | FR-06 | Đăng nhập đúng thì vào được trang quản trị, sai thì báo lỗi chung, không nói rõ sai tên hay sai mật khẩu |
| AC-06 | FR-06 | Access token hết hạn thì phiên tự gia hạn; sau khi đăng xuất, refresh token cũ không dùng lại được |
| AC-07 | FR-07, FR-08, FR-09 | Thêm, sửa, xóa được từng loại nội dung và dữ liệu còn nguyên khi tải lại trang |
| AC-08 | FR-09 | Link không phải YouTube bị từ chối kèm thông báo rõ ràng |
| AC-09 | FR-11 | Nội dung nháp không xuất hiện trong danh sách công khai, mở link trực tiếp nhận lỗi 404 |
| AC-10 | FR-12 | Ảnh tải lên hiện trong nội dung; người chưa đăng nhập không tải lên được |
| AC-11 | FR-13, FR-14 | Chạy lệnh tạo tài khoản lần hai bị từ chối; đặt lại mật khẩu thì các phiên cũ hết hiệu lực |

## 12. Assumptions và Constraints (Giả định và ràng buộc)

**Giả định**

- Lượng truy cập nhỏ, phù hợp với giới hạn của gói miễn phí.
- Giao diện và nội dung bản đầu dùng tiếng Việt.
- Việc giải thích thuật ngữ cho dễ hiểu nằm ở cách viết bài, không phải một tính năng riêng.

**Ràng buộc**

- Phát triển trên Windows, dự án đặt tại `D:\personal-hub`.
- MongoDB Atlas miễn phí: 512 MB dữ liệu, tối đa 100 thao tác mỗi giây ([nguồn](https://www.mongodb.com/cloud/pricing)).
- Cloudinary miễn phí: 25 credit, tính theo 30 ngày gần nhất ([nguồn](https://cloudinary.com/documentation/billing_and_plans)).
- Máy chủ miễn phí có thể ngủ khi không có người truy cập. Xem ADR-017 và ADR-018 trong [DECISIONS](DECISIONS.md).

## 13. Điểm cần bạn xác nhận

Các điểm này chưa được trao đổi. Cột đề xuất **chưa có hiệu lực** cho tới khi bạn duyệt.

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Một bài viết có mấy chủ đề? | Có thể có nhiều chủ đề, tự gõ khi viết bài |
| Q2 | Danh sách sắp xếp thế nào? | Mới đăng nhất lên đầu |
| Q3 | Xóa nội dung thì có khôi phục được không? | Xóa hẳn, có hộp xác nhận trước khi xóa |
| Q4 | Xóa dự án thì video đang gắn với nó ra sao? | Giữ video, chỉ bỏ liên kết |
| Q5 | Đổi tiêu đề sau khi đăng thì đường link có đổi không? | Không đổi, để link đã chia sẻ không bị hỏng |
| Q6 | Giới hạn đăng nhập sai là bao nhiêu? | 5 lần sai trong 15 phút thì tạm khóa 15 phút |
| Q7 | Website hiển thị tên gì? | Bạn quyết định |
