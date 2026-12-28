# SPEC: Nối kiến thức, và cỏ ở trang chủ

- Ngày: 29/12/2026. Chi tiết cho đợt 5 của [kế hoạch](../plans/2026-12-29-big-update-noi-dung.md), kèm phần cỏ bạn yêu cầu cùng ngày.
- Không thêm thư viện nào. Chỗ ghi **(mình chọn)** thì bạn đổi được.

## 1. Nối bài với nhau

- **BR-50.** Gõ `[[` trong trình soạn thì hiện danh sách bài đã đăng, gõ tiếp để lọc, tìm không dấu cũng ra. Chọn xong thì chèn link Markdown thường `[Tên bài](/posts/duong-dan)`. Không có cú pháp riêng, nên bài chép đi nơi khác vẫn đọc được. **(mình chọn)**
- Vài bộ gõ tiếng Việt đổi `[` thành `ơ`. Khi đó gõ `/link` rồi chọn **Link to a post** thì ra cùng danh sách.
- Bài nháp không có trong danh sách, vì link tới bài nháp là link hỏng với người đọc. Bài đang mở cũng không có.
- **BR-51.** Cuối bài có mục **Mentioned in**: các bài đã đăng có link tới bài này, mới nhất trước. Link gõ tay cũng tính, kể cả link đầy đủ có tên miền. Link nằm trong code thì không tính.
- Bài đã có trong **Mentioned in** thì không lặp lại ở **Read next**.

## 2. Từ điển thuật ngữ

- Trang **Glossary** trong quản trị: chữ, các cách viết khác, giải thích ngắn (tối đa 300 ký tự). Tối đa 200 mục.
- **BR-52.** Lần đầu một chữ xuất hiện trong mỗi bài thì được gạch chân chấm. Rê chuột, bấm, chạm, hoặc dùng bàn phím thì hiện giải thích. Viết một lần, mọi bài dùng chung.
- **BR-53.** Chỉ khớp cả chữ, không phân biệt hoa thường: `RAG` không khớp trong `fragment`. Hai mục cùng khớp thì lấy mục dài hơn. Không đánh dấu trong tiêu đề, link và code.
- **BR-54.** Hai mục không được trùng chữ hay cách viết, vì khi đó không biết phải hiện giải thích nào.
- Sửa từ điển thì trang công khai được tạo lại. Trang xem trước trong trình soạn cũng đánh dấu như thật.

| API | Nhận | Trả |
|---|---|---|
| `GET /api/admin/glossary` | | Danh sách, xếp theo chữ |
| `POST /api/admin/glossary` | `{ term, aliases, definition }` | Mục mới. Trùng chữ thì `409 TERM_TAKEN`, đủ 200 mục thì `409 GLOSSARY_FULL` |
| `PUT /api/admin/glossary/:id` | `{ term, aliases, definition }` | Mục sau khi sửa |
| `DELETE /api/admin/glossary/:id` | | 204 |

`Snapshot` có thêm `glossary`, thiếu thì coi là trống. Collection mới `glossary`, khôi phục từ sao lưu thì chỉ thêm mục còn thiếu.

## 3. Tiến độ chuỗi bài

- **BR-55.** Đọc hết một bài thì trình duyệt của người đọc nhớ bài đó đã đọc. Không gửi gì về máy chủ, không cần tài khoản.
- Đầu mỗi bài trong chuỗi có một hàng vạch, mỗi vạch một phần: phần đã đọc, phần đang mở, phần chưa đọc.
- Trang của chuỗi ghi đã đọc mấy phần, dấu tích ở bài đã đọc, và nút tới phần nên đọc tiếp.

## 4. Cỏ ở trang chủ

- Mẫu là cỏ trong tranh trang About: mỗi lá là hai đường cong gặp nhau ở ngọn, mọc thành cụm cao thấp khác nhau, xen vài nhánh có lá.
- Thay hai chỗ có hình tam giác: gai trên ngọn đồi gần, và dải tam giác ở lớp giữa. Dải đó vốn vẽ rừng thông xa, nhưng nhìn như gai, nên đổi thành đồng cỏ xa cùng màu, cùng địa hình. **(mình chọn)**
- Không đổi bố cục, chữ, màu, cây lớn, cậu bé, núi, đom đóm và chuyển động khi cuộn.

## 5. Đạt khi

- **AC-70.** Gõ `[[rag` rồi Enter: có link tới bài đã đăng. Đăng xong, bài kia có mục **Mentioned in**.
- **AC-71.** Thêm một thuật ngữ: chữ đó được gạch chấm ở mọi bài đã đăng có nó, đúng một lần mỗi bài. Chạm trên điện thoại hiện giải thích, không tràn ra ngoài màn hình.
- **AC-72.** Đọc hết phần 1 của chuỗi, mở lại trang chuỗi: phần 1 có dấu tích, nút dẫn tới phần 2.
- **AC-73.** Trang chủ không còn hình tam giác nào ở lớp cỏ. Bố cục và màu giữ nguyên ở máy tính và điện thoại.

## 6. Thứ tự viết code

1. Hợp đồng chung, máy chủ của từ điển, `Snapshot`.
2. Hiển thị: đánh dấu thuật ngữ, **Mentioned in**, tiến độ chuỗi.
3. Trang quản trị Glossary, menu `[[`.
4. Chrome thật, review độc lập, tài liệu, gộp vào `main`.
