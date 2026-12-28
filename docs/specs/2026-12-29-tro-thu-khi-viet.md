# SPEC: Trợ thủ khi viết

- Ngày: 29/12/2026. Chi tiết cho đợt 4 của [kế hoạch](../plans/2026-12-29-big-update-noi-dung.md).
- Không thêm thư viện nào. Chỗ ghi **(mình chọn)** thì bạn đổi được.

## 1. Gõ `/` để chèn

- **BR-42.** Gõ `/` ở đầu dòng thì hiện menu: tiêu đề, danh sách, trích dẫn, hộp ghi chú, thẻ so sánh, prompt, code, công thức, bảng, sơ đồ, ảnh, video. Gõ tiếp để lọc, tìm được cả tiếng Việt có dấu hay không dấu (`/bảng`, `/bang`, `/table`).
- **BR-43.** Gõ `/` giữa câu, sau một khoảng trắng, thì chỉ hiện việc chèn trong dòng: link và trích nguồn `[@...]` của bài. Nhờ vậy gõ `5 km / giờ` không bị menu chen vào.
- Mũi tên lên xuống để chọn, Enter hoặc Tab để chèn, Esc để đóng. Không có mục nào khớp thì menu tự đóng, chữ đã gõ còn nguyên.
- Chỉ mở khi bạn gõ, không mở khi dán. Trong khối code hay code giữa dòng thì không mở, để gõ `cd /` rồi Enter vẫn xuống dòng.
- Đưa con trỏ đi chỗ khác hoặc bấm ra ngoài ô soạn thì menu đóng.

## 2. Bôi đen rồi nhờ AI

- Nút **AI** cạnh **Import .md**. Bôi đen trước rồi chọn: **Make it shorter**, **Explain it more simply**, **Fix spelling and grammar**. Hai việc cho cả bài: **Suggest titles**, **Suggest an excerpt**.
- **BR-44.** AI không bao giờ tự thay chữ. Bản cũ và bản mới hiện cạnh nhau, bấm **Replace** mới thay, và Ctrl+Z lấy lại được. Tiêu đề và mô tả nằm ngoài ô soạn nên có nút **Undo** riêng.
- **BR-45.** Bản mới làm mất nguồn `[@...]`, link hoặc ảnh so với bản cũ thì có dòng cảnh báo.
- **BR-46.** Việc này không cho AI dùng công cụ nào. Chữ trong bài là thứ để sửa, không phải lệnh cho AI.
- Mỗi lần nhờ là một lượt trong hạn mức của dịch vụ AI bạn đang dùng. Dùng chung khóa và model ở trang AI writer.

| API | Nhận | Trả |
|---|---|---|
| `POST /api/admin/assistant/rewrite` | `{ task, text }`. `task`: `shorten`, `simplify`, `proofread` (tối đa 10.000 ký tự), `titles`, `excerpt` (tối đa 60.000 ký tự) | Luồng sự kiện giống `/messages`, chỉ có `text`, `error`, `done` |

## 3. Bảng theo dõi bài

- Trang **Board** có bốn cột: **Ideas**, **Writing**, **Ready to publish**, **Published** (10 bài mới nhất, kèm link xem hết).
- **BR-47.** Bài nháp có thêm dấu **sẵn sàng đăng**, do bạn tự đánh. Dấu này chỉ để bạn theo dõi, không tự đăng gì. Đăng hoặc gỡ bài thì dấu mất.
- Chuyển cột bằng menu **Move to** trên thẻ, dùng được bằng bàn phím và trên điện thoại. Chuyển xong thì bàn phím đi theo thẻ sang cột mới. Trên máy tính kéo thả cũng được.
- **BR-48.** Chuyển vào hoặc ra khỏi **Published** thì hỏi lại trước, vì người đọc thấy ngay. **(mình chọn)**
- Bài chưa đủ điều kiện đăng thì thẻ báo lỗi và có link mở bài.
- **BR-49.** Đánh dấu, ghim hay đổi trạng thái ở nơi khác mà chữ của bài không đổi thì trình soạn đang mở vẫn lưu tiếp, không báo xung đột. Riêng bài vừa được đăng ở nơi khác thì vẫn dừng, để phần viết dở không ra công khai. Vừa được gỡ thì lưu tiếp.

| API | Nhận | Trả |
|---|---|---|
| `POST /api/admin/articles/:id/mark-ready` | `{ version }` | `AdminArticle`. Bài đang đăng thì `409 ARTICLE_ALREADY_PUBLISHED` |
| `POST /api/admin/articles/:id/unmark-ready` | `{ version }` | `AdminArticle` |

`ArticleListItem` có thêm `isReady`. `articles.isReady`, thiếu thì coi là `false`.

## 4. Đạt khi

- **AC-65.** Gõ `/bang` rồi Enter: chữ `/bang` biến mất và có một bảng. Gõ `a / b` thì không có gì xảy ra.
- **AC-66.** Bôi đen một đoạn, nhờ viết gọn, bấm Replace: chỉ đoạn đó đổi. Ctrl+Z trả lại như cũ.
- **AC-67.** Đoạn bôi đen có câu ra lệnh cho AI: AI không có công cụ nào để làm theo.
- **AC-68.** Chuyển một ý qua đủ bốn cột tới khi đăng, chỉ dùng bàn phím.
- **AC-69.** Đang viết mà đánh dấu sẵn sàng ở cửa sổ khác: tự lưu chạy tiếp, dấu không mất.

## 5. Thứ tự viết code

1. Máy chủ: `isReady` và hai đường dẫn, rồi `rewrite`.
2. Web: BR-49, menu `/`, hộp thoại AI, trang Board.
3. Chrome thật, review độc lập, tài liệu.
