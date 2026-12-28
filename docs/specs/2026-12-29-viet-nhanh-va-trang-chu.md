# SPEC: Viết nhanh, trang chủ mới, đưa bài đi xa

- Ngày: 29/12/2026. Chi tiết cho đợt 1, 2, 3 của [kế hoạch](../plans/2026-12-29-big-update-noi-dung.md).
- Không thêm thư viện nào. Chỗ ghi **(mình chọn)** thì bạn đổi được.

## 1. Tự lưu bài nháp

- **BR-37.** Bài **nháp** tự lưu lên máy chủ khi ngừng gõ 3 giây. Bài **đã đăng** không bao giờ tự lưu, phải bấm Save, để người đọc không thấy phần đang viết dở.
- **BR-38.** Tự lưu gặp xung đột thì chỉ hiện một dòng báo và tạm dừng, không bật hộp thoại chen vào lúc đang gõ. Bấm **Choose a version** thì mới hỏi giữ bản nào. Lưu bị lỗi thì thôi, cho tới khi bạn sửa tiếp.
- Đổi loại bài thì đợi bạn bấm Save, vì ghi chú thay luôn tiêu đề và mô tả.
- Bản lưu tạm trong trình duyệt vẫn còn, cho lúc mất mạng.
- Lịch sử: bản bạn tự bấm lưu luôn được cất. Bản tự lưu chỉ cất cách nhau ít nhất 5 phút, nên buổi viết dài không đẩy mất bản cũ. Vì vậy `articles` có thêm `isAutosaved`, và `PATCH` nhận thêm `isAutosave`.

## 2. Hộp ý tưởng

- **BR-39.** Một ý là một đoạn chữ từ 1 tới 2.000 ký tự. Tối đa 500 ý, để hộp không phình mãi.
- Ghi nhanh: Ctrl+K, gõ rồi chọn **Save as an idea**. Hoặc vào trang **Ideas** trong menu.
- **Turn into a draft** tạo bài nháp có sẵn chữ của ý và xóa ý đó, trong một transaction, nên không có lúc nào mất cả hai.
- Ý bị xóa là xóa hẳn, không vào thùng rác. Có hỏi lại trước khi xóa.
- Ý nằm trong file sao lưu. Người đọc không bao giờ thấy.

| API | Nhận | Trả |
|---|---|---|
| `GET /api/admin/ideas` | | mọi ý, mới nhất trước |
| `POST /api/admin/ideas` | `{ text }` | `201`, ý vừa tạo. Đủ 500 thì `409 IDEA_LIMIT_REACHED` |
| `DELETE /api/admin/ideas/:id` | | `204` |
| `POST /api/admin/ideas/:id/draft` | | `201`, bài nháp |

Collection `ideas`: `{ _id, text, createdAt }`.

## 3. Notes

- **BR-40.** Loại bài mới `note`. Chỉ cần có nội dung là đăng được.
- **BR-41.** Máy chủ tự đặt tiêu đề của note từ dòng chữ đầu tiên (tối đa 80 ký tự), và mô tả từ phần chữ sau đó. Nhờ vậy tìm kiếm, link chia sẻ, RSS chạy được mà bạn không phải điền gì.
- Trên `/notes`, mỗi note có tên neo riêng, để bấm nguồn của note này không nhảy sang note kia.
- Note có trang riêng ở `/posts/<slug>`, và trang `/notes` hiện đủ nội dung các note, mới nhất trước.
- Note không nằm trong danh sách **Posts**, để hai loại không lẫn vào nhau.

## 4. Mẫu bài

`POST /api/admin/articles` nhận thêm `content` (không bắt buộc). Nút **New post** có năm mẫu: giải thích khái niệm, hướng dẫn từng bước, nhật ký thử nghiệm, điểm tin, tổng kết dự án. Mẫu chỉ là các đề mục và câu gợi ý, không có nội dung bịa sẵn.

## 5. Trang chủ mới

Cảnh rừng đêm giữ nguyên. Mục nào trống thì ẩn.

1. **Đọc tiếp:** bài đang đọc dở, từ 5% tới 90%. Chỉ lưu trong trình duyệt của người đọc, giữ một bài gần nhất, quá 30 ngày thì bỏ. Đã đọc hết thì cuộn ngược lên cũng không tính là đang đọc dở.
2. **Bài nổi bật:** bài ghim gần nhất, có ảnh lớn nếu bài có ảnh bìa. Chưa ghim bài nào thì ẩn. Không lặp lại ở danh sách bên dưới.
3. **Bài gần đây** và **Notes** cạnh nhau trên màn hình rộng.
4. **Dự án**, **chuỗi bài** như cũ.
5. **Khám phá theo chủ đề:** tên, số bài, và một bài nên đọc đầu tiên: bài ghim, không có thì bài cũ nhất của chủ đề. **(mình chọn)**
6. **Đang học gì:** ô `nowLearning` trong Settings, tối đa 500 ký tự, kèm ngày sửa gần nhất của riêng ô đó.

## 6. Đưa bài đi xa

- **RSS** ở `/rss.xml`: 30 bài mới nhất, gồm cả note và dự án. Có link ở cuối trang và thẻ để ứng dụng đọc tin tự tìm thấy.
- **Ảnh chia sẻ:** trong Details, nút **Make a cover from the title** vẽ ảnh 1200×630 ngay trong trình duyệt với tiêu đề và cảnh rừng đêm, rồi tải lên như ảnh thường. **(mình chọn)** Vẽ lúc tạo trang thì phải thêm thư viện, còn cách này không cần, và bạn xem được ảnh trước khi đăng.
- **Bài đăng mạng xã hội:** nút **Write a social post** mở trợ lý với câu lệnh soạn sẵn. Bạn sửa rồi tự đăng.

## 7. Đạt khi

- **AC-58.** Gõ vào bài nháp rồi đợi: máy khác mở ra thấy chữ mới. Bài đã đăng thì không có request nào được gửi.
- **AC-59.** Ghi một ý bằng Ctrl+K, biến thành bài nháp: bài có chữ đó, ý biến khỏi hộp.
- **AC-60.** Đăng note chỉ có một câu: hiện ở `/notes` và trang chủ, không hiện ở `/posts`.
- **AC-61.** Trang chủ không có bài ghim, note, chủ đề thì không để lại khung trống.
- **AC-62.** Đọc nửa bài rồi về trang chủ: có link đọc tiếp. Đọc hết thì link biến mất.
- **AC-63.** `/rss.xml` đọc được bằng bộ phân tích XML chuẩn, kể cả tiêu đề có `&` và `<`.
- **AC-64.** Bật tính năng mới trên database cũ: mọi bài và thiết lập cũ vẫn đọc được.

## 8. Thứ tự viết code

Mỗi việc: test hỏng trước, code, rồi `pnpm check`.

1. Máy chủ: note, `content` khi tạo bài, `nowLearning`.
2. Máy chủ: hộp ý tưởng.
3. Web quản trị: tự lưu, mẫu bài, note trong trình soạn, trang Ideas, Ctrl+K, ô Now learning.
4. Web công khai: `/notes`, trang chủ, đọc tiếp, RSS.
5. Ảnh bìa tự vẽ, bài đăng mạng xã hội.
6. Chrome thật, review độc lập, tài liệu.
