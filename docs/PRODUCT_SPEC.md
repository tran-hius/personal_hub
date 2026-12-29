# PRODUCT SPEC: Đặc tả sản phẩm HieuTran.in

- Phiên bản: 1.0, ngày 27/12/2026. Thay cho `SPEC.md` bản 0.1
- Trạng thái: **đã duyệt ngày 27/12/2026**
- Liên quan: [ARCHITECTURE](ARCHITECTURE.md), [DATABASE_DESIGN](DATABASE_DESIGN.md), [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md), [DECISIONS](DECISIONS.md), [OPEN_QUESTIONS](OPEN_QUESTIONS.md), [PROGRESS](PROGRESS.md)

Cột TT: **XN** là bạn xác nhận trực tiếp. **DĐX** là đề xuất của mình mà bạn đã duyệt bằng câu "còn lại thì theo ý bạn". Cả hai đều có hiệu lực, tách ra để sau này biết ý nào từ đâu.

## 1. Tổng quan

HieuTran.in là nơi một người viết, sắp xếp, đăng và lưu giữ kiến thức. Bài viết là trung tâm: viết bằng Markdown, gắn nhiều chủ đề, trích dẫn được nguồn, nhúng được video YouTube.

**Vấn đề:** chủ trang chưa có một nơi của riêng mình để gom kiến thức và dự án lại, trình bày cho người khác đọc và hiểu.

**Không nhằm:** chứng minh năng lực hay xin việc, và không phải một mẫu blog có sẵn.

## 2. Mục tiêu

| Mã | Mục tiêu |
|---|---|
| O1 | Người đọc hiểu được nội dung, kể cả khi mới tìm hiểu |
| O2 | Ai có link cũng đọc được, không cần đăng nhập |
| O3 | Chủ trang viết và đăng bài nhanh, không phải sửa code |
| O4 | Nội dung không mất vì xóa nhầm |
| O5 | Mỗi thông tin trích dẫn truy được về nguồn gốc |
| O6 | Thêm được loại nội dung mới sau này mà không phải làm lại kiến trúc |
| O7 | Vận hành bằng dịch vụ miễn phí |

## 3. Người dùng

| Vai trò | Quyền |
|---|---|
| Người đọc | Xem nội dung đã đăng |
| Chủ trang (một người duy nhất) | Đăng nhập, quản lý toàn bộ nội dung |

## 4. Yêu cầu chức năng

### 4.1 Trang công khai

| Mã | Yêu cầu | TT |
|---|---|---|
| FR-01 | Trang chủ: slogan, lời giới thiệu và các mảng quan tâm (ghi cố định trong code), bài viết gần đây, dự án gần đây, chuỗi bài. Bài ghim đứng trước, rồi tới bài mới đăng. Nền bầu trời sao trên mọi trang công khai, tự đứng yên khi máy bật "giảm chuyển động". Chi tiết ở [HOME_BRIEF](design/HOME_BRIEF.md) | XN |
| FR-02 | Danh sách bài viết, lọc được theo chủ đề | XN |
| FR-03 | Trang đọc bài: tiêu đề, mô tả ngắn, ảnh bìa, chủ đề, ngày đăng, ngày cập nhật, nội dung | XN |
| FR-04 | Danh sách chủ đề và trang của từng chủ đề | XN |
| FR-05 | Danh sách dự án (bài viết thuộc loại dự án) | XN |
| FR-06 | Trang giới thiệu | XN |
| FR-07 | Hiện thời gian đọc ước tính | DĐX |
| FR-52 | Trang đọc bài có mục lục, vạch tiến độ, nút chép link, giới thiệu người viết và tối đa ba bài đọc tiếp chung chủ đề | XN |

### 4.2 Quản lý bài viết

| Mã | Yêu cầu | TT |
|---|---|---|
| FR-08 | Tạo, sửa bài với đủ các trường ở FR-03, kèm danh sách nguồn | XN |
| FR-09 | Chọn loại bài: bài viết, ghi chú hoặc dự án. Dự án có sẵn dàn ý "là gì, làm thế nào, học được gì" | XN |
| FR-10 | Trạng thái nháp và đã đăng. Gỡ bài đã đăng về nháp được | XN |
| FR-11 | Slug tự tạo từ tiêu đề, sửa được trước lần đăng đầu tiên, cố định sau đó | XN phần cố định, DĐX phần tự tạo |
| FR-12 | Bài mới đăng tự lên đầu. Ghim được bài. Chọn được kiểu sắp xếp mặc định | XN |
| FR-13 | Các kiểu sắp xếp: mới đăng nhất, cũ nhất, mới cập nhật nhất | DĐX |
| FR-14 | Tải ảnh lên Cloudinary, dùng làm ảnh bìa và ảnh trong bài | XN |
| FR-15 | Cảnh báo khi bài đang được sửa ở một cửa sổ khác, không ghi đè lặng lẽ | DĐX |

### 4.3 Viết bằng Markdown

| Mã | Yêu cầu | TT |
|---|---|---|
| FR-16 | Hỗ trợ tiêu đề, đoạn văn, đậm, nghiêng, danh sách có thứ tự và không, danh sách lồng, trích dẫn khối, khối code, code trong dòng, bảng, link, ảnh, đường kẻ ngang | XN |
| FR-17 | Tô màu cú pháp code | XN |
| FR-18 | Công thức toán bằng KaTeX | XN |
| FR-19 | Sơ đồ bằng Mermaid | XN |
| FR-53 | Hộp ghi chú, thẻ so sánh, khối prompt và code có nút Chép, chú thích dưới ảnh. Cách viết ở [WRITING](WRITING.md) | XN |
| FR-20 | Xem trước dùng cùng bộ hiển thị với trang công khai | XN |
| FR-21 | Màn hình viết và xem trước cạnh nhau, có chế độ toàn màn hình | DĐX |
| FR-22 | Lưu bằng nút và Ctrl+S, có dấu hiệu chưa lưu, hỏi lại khi rời trang | DĐX |
| FR-23 | Khôi phục phần chưa lưu từ trình duyệt sau khi lỡ đóng trang. Nếu bài trên máy chủ đã mới hơn thì báo xung đột | DĐX |

Tự động lưu lên máy chủ để cho bản sau. FR-22 và FR-23 đã tránh được mất bài, trong khi tự động lưu dễ đưa nội dung dang dở lên bài đã đăng.

### 4.4 Nguồn và trích dẫn

Ba khái niệm tách riêng:

| Khái niệm | Trong sản phẩm này |
|---|---|
| Nguồn gắn với bài | Một mục trong danh sách nguồn của bài, có thông tin đầy đủ |
| Trích dẫn trong bài | Ký hiệu `[@ten-nguon]` đặt đúng chỗ trong nội dung, trỏ tới một nguồn |
| Tài liệu được lưu trữ | File do hệ thống giữ. **Bản đầu không có**, PDF chỉ dẫn link |

| Mã | Yêu cầu | TT |
|---|---|---|
| FR-24 | Mỗi bài có danh sách nguồn riêng: trang web, tài liệu kỹ thuật, bài nghiên cứu, PDF, ấn phẩm khác, nhập tay | XN |
| FR-25 | Trường của nguồn: tên ngắn, tiêu đề (bắt buộc); tác giả, link, nhà xuất bản, ngày xuất bản, ngày truy cập, ghi chú (không bắt buộc) | DĐX |
| FR-26 | `[@ten-nguon]` hiện thành số có link tới nguồn ở cuối bài | XN |
| FR-27 | Cuối bài tự hiện danh sách nguồn. Nguồn được trích dẫn đánh số theo thứ tự xuất hiện, nguồn chưa trích dẫn nằm sau | XN phần danh sách, DĐX phần thứ tự |
| FR-28 | Không đăng được bài, và không lưu được bài đang đăng, khi có `[@ten-nguon]` không khớp nguồn nào. Thông báo chỉ rõ chỗ sai | DĐX |

### 4.5 Video YouTube

| Mã | Yêu cầu | TT |
|---|---|---|
| FR-29 | Video nằm trong bài, thêm bằng link YouTube, không tải video lên | XN |
| FR-30 | Link YouTube đứng riêng một dòng hiện thành trình phát. Link nằm giữa câu vẫn là link thường | DĐX |
| FR-31 | Luôn có link "Xem trên YouTube" dưới trình phát để dùng khi không nhúng được | XN |

### 4.6 Chủ đề

| Mã | Yêu cầu | TT |
|---|---|---|
| FR-32 | Tạo, đổi tên, sắp thứ tự, xóa chủ đề. Một bài có nhiều chủ đề | XN |
| FR-33 | Trước khi xóa chủ đề, báo số bài đang dùng nó | DĐX |

### 4.7 Thùng rác

| Mã | Yêu cầu | TT |
|---|---|---|
| FR-34 | Xóa bài thì bài vào thùng rác, ghi lại lúc xóa và lúc hết hạn | XN |
| FR-35 | Danh sách thùng rác: lúc xóa, thời gian còn lại, nút khôi phục, nút xóa hẳn | XN |
| FR-36 | Quá 48 giờ thì tự xóa hẳn, có ghi log | XN |
| FR-37 | Xóa hẳn bằng tay: hộp xác nhận nói rõ không hoàn tác được, nhập lại mật khẩu, máy chủ kiểm tra rồi mới xóa. Mỗi lần một bài | XN |

### 4.8 Tài khoản, thiết lập, nhật ký

| Mã | Yêu cầu | TT |
|---|---|---|
| FR-38 | Đăng nhập, tự gia hạn phiên, đăng xuất | XN |
| FR-39 | Tạo tài khoản một lần và đặt lại mật khẩu bằng lệnh | XN |
| FR-40 | Sửa slogan, lời giới thiệu, trang giới thiệu và kiểu sắp xếp mặc định của các trang danh sách | XN |
| FR-41 | Ghi nhật ký: đăng nhập, đăng và gỡ bài, xóa, khôi phục, xóa hẳn, dọn tự động. Đăng nhập sai chỉ ghi tối đa 20 dòng mỗi giờ (OQ-12) | XN phần dọn tự động, DĐX phần còn lại |
| FR-42 | Trang quản trị báo khi trang công khai chưa cập nhật xong hoặc cập nhật lỗi | DĐX |

**Các mục của trang quản trị (XN):** Tổng quan (trang mở đầu), Bài viết, Trình soạn bài, Chủ đề, Kho ảnh, Hoạt động, Thùng rác, Thiết lập. Nguồn được quản lý ngay trong trình soạn bài.

### 4.9 Bổ sung từ dự án the-margin

Bạn chọn ngày 27/12/2026. Không lấy: hẹn giờ đăng, link xem thử bài nháp, bình luận, bản tin qua email.

| Mã | Yêu cầu | TT |
|---|---|---|
| FR-43 | Lịch sử của từng bài: mỗi lần lưu cất lại bản trước đó, tối đa 30 bản. 10 bản gần nhất giữ đủ, bản cũ hơn thưa dần. So sánh từng dòng và mở lại được | XN |
| FR-44 | Thanh công cụ định dạng Markdown, tải bài về và nhập bài từ file `.md` | XN |
| FR-45 | Kiểm tra trước khi đăng: số chữ, thời gian đọc, độ dài tiêu đề và mô tả, trích dẫn, ảnh, thẻ khi chia sẻ link | XN |
| FR-46 | Đếm lượt xem: biểu đồ 7, 30, 90 ngày, bài xem nhiều, người đọc tới từ đâu. Tự đếm, không lưu thông tin nhận ra người đọc | XN |
| FR-47 | Kho ảnh: mọi ảnh đã tải, đang dùng ở bài nào, ảnh nào sắp bị dọn. Chọn lại ảnh cũ khi soạn bài | XN |
| FR-48 | Xem nhật ký, xem các thiết bị đang đăng nhập và đăng xuất từ xa | XN |
| FR-49 | Bảng lệnh Ctrl+K để mở nhanh bài hoặc trang | XN |
| FR-50 | Người đọc tìm bài theo tiêu đề và nội dung, gõ không dấu vẫn ra. Làm ở M5 | XN |
| FR-51 | Chuỗi bài: gom nhiều bài thành loạt có thứ tự, có trang riêng. Làm ở M5 | XN |
| FR-54 | Trợ lý viết bài nổi trên mọi trang quản trị, trang công khai không có. Tìm tin, đọc nguồn, đọc bài của trang và đề xuất bản nháp. Không tự lưu, không tự đăng, không đổi thiết lập, không chạy lệnh | XN |
| FR-55 | Trang AI writer: chọn Gemini hoặc Claude; nhập, thay, xóa khóa của từng dịch vụ; chọn model trong danh sách khóa đó dùng được; thêm, sửa, bật tắt, xóa kỹ năng, nhập được từ file `SKILL.md` | XN |
| FR-56 | Quản lý plugin của trợ lý: thêm từ thư mục trên máy, xem phiên bản, ngày thêm và từng kỹ năng bên trong, bật tắt cả gói hoặc từng kỹ năng, cập nhật, gỡ | XN |
| FR-58 | Các chỉ số ở trang Overview chạy lên khi hiện ra. Máy bật giảm chuyển động thì hiện luôn số thật | XN |
| FR-57 | Ô chat: gửi kèm file chữ, chọn bài bằng `@`, chọn kỹ năng bằng `/`, đổi model và mức suy nghĩ tại chỗ, nói thành chữ | XN |
| FR-59 | Trang công khai: quầng sáng vàng ấm và đom đóm đi theo chuột. Trang đọc bài chỉ có quầng sáng mờ. Không chạy với cảm ứng và khi máy bật giảm chuyển động | XN |
| FR-60 | Trang quản trị tự báo chuyện bất thường: số chưa đọc ở thanh bên, dải đỏ với mức Critical, trang Security giữ 90 ngày. Việc nặng gửi thêm email nếu đã cài | XN |
| FR-61 | Đăng nhập 2 lớp bằng mã 6 số và mã dự phòng, tự bật tắt trong trang Security. Quy tắc BR-20 đến BR-27 ở [spec riêng](specs/2026-12-29-dang-nhap-2-lop.md) | XN |
| FR-62 | Đổi mật khẩu ngay trên web, các thiết bị khác bị đăng xuất | XN |
| FR-63 | Nút xử lý ngay trong từng cảnh báo | XN |
| FR-64 | Mã đăng nhập qua email, làm lớp thứ hai hoặc dự phòng cho ứng dụng. Quy tắc BR-30 đến BR-36 ở [spec riêng](specs/2026-12-29-ma-qua-email.md) | XN |
| FR-65 | Bài nháp tự lưu lên máy chủ, hộp ý tưởng, ghi chú ngắn, năm mẫu bài. Quy tắc BR-37 đến BR-41 ở [spec riêng](specs/2026-12-29-viet-nhanh-va-trang-chu.md) | XN |
| FR-66 | Trang chủ có bài nổi bật, ghi chú, khám phá theo chủ đề, đang học gì, đọc tiếp. Không có mục Start here | XN |
| FR-70 | Trời đêm sống ở trang chủ: parallax theo chuột, sao băng, sương trôi. Quy tắc BR-56 đến BR-60 ở [spec riêng](specs/2026-12-29-troi-dem-song.md) | XN |
| FR-69 | Gõ `[[` để nối bài, mục Mentioned in, từ điển thuật ngữ, tiến độ chuỗi bài. Quy tắc BR-50 đến BR-55 ở [spec riêng](specs/2026-12-29-noi-kien-thuc.md) | XN |
| FR-68 | Gõ `/` để chèn, nhờ AI sửa đoạn đang chọn hoặc gợi ý tiêu đề, trang Board bốn cột. Quy tắc BR-42 đến BR-49 ở [spec riêng](specs/2026-12-29-tro-thu-khi-viet.md) | XN |
| FR-67 | RSS, ảnh bìa vẽ từ tiêu đề, nhờ trợ lý viết bài đăng mạng xã hội | XN |

## 5. Quy tắc nghiệp vụ

| Mã | Quy tắc | TT |
|---|---|---|
| BR-01 | Hệ thống chỉ có một tài khoản, không có đăng ký | XN |
| BR-02 | Người đọc chỉ thấy bài đã đăng và không nằm trong thùng rác | XN |
| BR-03 | Bài mới đăng nhất đứng đầu theo mặc định, sau các bài ghim | XN |
| BR-04 | Bài trong thùng rác khôi phục được trong 48 giờ | XN |
| BR-05 | Bài khôi phục trở về trạng thái nháp | XN |
| BR-06 | Đưa vào thùng rác thì bài bị bỏ ghim. Slug vẫn được giữ chỗ tới khi xóa hẳn | DĐX |
| BR-07 | Xóa hẳn bằng tay luôn cần mật khẩu, dù đang đăng nhập | XN |
| BR-08 | Sai mật khẩu 5 lần thì chờ 15 phút, tái phạm thì chờ lâu hơn. Đăng nhập và xác nhận xóa đếm riêng. Bị chặn xóa thì vẫn viết bài bình thường. Người lạ dò mật khẩu không khóa được thiết bị bạn từng dùng | XN |
| BR-09 | Xóa chủ đề không xóa bài, chỉ gỡ chủ đề khỏi bài | XN |
| BR-10 | Link bài không đổi sau lần đăng đầu tiên | XN |
| BR-11 | Ngày đăng là ngày đăng lần đầu, gỡ rồi đăng lại không đổi | DĐX |
| BR-12 | Ảnh trong bài phải nằm trên Cloudinary của chủ trang | DĐX |
| BR-13 | Xóa hẳn bài thì ảnh chỉ thuộc bài đó cũng bị xóa khỏi Cloudinary | DĐX |
| BR-14 | Bài thiếu tiêu đề, mô tả ngắn, nội dung hoặc slug hợp lệ thì không đăng được. Bài đang đăng cũng không lưu được nếu thiếu các phần này | DĐX |
| BR-15 | Đủ 48 giờ thì bài trong thùng rác coi như đã xóa, kể cả khi việc dọn chưa chạy | DĐX |
| BR-16 | Chỉ xóa hẳn được bài đang ở trong thùng rác. Bài trong thùng rác không sửa, đăng hay ghim được | DĐX |
| BR-17 | Ngày cập nhật chỉ đổi khi sửa tiêu đề, mô tả, ảnh bìa, nội dung hoặc nguồn. Ghim bài hay đổi chủ đề không làm đổi | DĐX |
| BR-18 | Ảnh còn nằm trong một bản cũ của bài thì chưa bị dọn, để mở lại bản đó vẫn đủ ảnh | DĐX |

## 6. Yêu cầu phi chức năng

| Mã | Yêu cầu | Cách kiểm tra | TT |
|---|---|---|---|
| NFR-01 | Dễ đọc trên điện thoại | Không cuộn ngang cả trang ở màn hình 360px; bảng, code, công thức dài cuộn trong khung riêng | XN |
| NFR-02 | Dễ tiếp cận | Dùng được bằng bàn phím, đạt độ tương phản WCAG AA | XN, mức AA là DĐX |
| NFR-03 | Chia sẻ link hiện đúng tiêu đề, mô tả, ảnh | Có sẵn trong HTML khi tắt JavaScript | XN |
| NFR-04 | Mọi thao tác quản trị cần đăng nhập | Gọi API không có token nhận lỗi 401 | XN |
| NFR-05 | Dữ liệu vào luôn được kiểm tra ở máy chủ | Dữ liệu sai nhận lỗi 400, không ghi database | XN |
| NFR-06 | Markdown không chạy được mã độc | Bộ test ở AC-12 | XN |
| NFR-07 | Mật khẩu, token, khóa bí mật không nằm trong code và log | Test tìm trong log, quét mã nguồn | XN |
| NFR-08 | Chi phí dịch vụ hằng tháng 0 đồng, không tính tên miền | Đối chiếu gói đang dùng | XN |
| NFR-09 | Người đọc không phải chờ máy chủ thức dậy | Mở bài khi máy chủ đang ngủ vẫn đọc được ngay | DĐX |
| NFR-10 | TypeScript strict, có lint, format, test | Lệnh kiểm tra chung không lỗi | XN |
| NFR-11 | API có giới hạn số lần gọi, một đợt gọi dồn dập không làm sập máy chủ | AC-31 | XN phần có giới hạn, mức cụ thể là DĐX |

## 7. Luồng chính

**Viết và đăng bài**

1. Tạo bài mới, chọn loại, hệ thống lưu thành nháp.
2. Viết Markdown, xem trước ngay bên cạnh.
3. Thêm nguồn vào danh sách, chèn `[@ten-nguon]` vào chỗ cần trích dẫn.
4. Tải ảnh, dán link YouTube nếu có, chọn chủ đề.
5. Bấm đăng. Hệ thống kiểm tra BR-14 và FR-28, lỗi thì chỉ rõ chỗ cần sửa.
6. Bài lên đầu danh sách sau khi trang công khai cập nhật xong.

**Xóa và khôi phục**

1. Bấm xóa, xác nhận, bài vào thùng rác và rời trang công khai.
2. Trong 48 giờ: khôi phục thì bài về nháp.
3. Quá 48 giờ: hệ thống tự xóa hẳn.

**Xóa hẳn bằng tay**

1. Trong thùng rác, bấm xóa hẳn.
2. Hộp xác nhận nêu tên bài và nói rõ không hoàn tác được.
3. Nhập lại mật khẩu, bấm nút xóa hẳn.
4. Máy chủ kiểm tra mật khẩu. Đúng thì xóa và ghi nhật ký. Sai thì báo còn mấy lần thử.

## 8. Phạm vi bản đầu

**Trong phạm vi:** FR-01 đến FR-70, NFR-01 đến NFR-11. Bỏ bớt mục nào phải được bạn đồng ý.

**Để sau:** kéo thả thứ tự từng bài, xóa hẳn nhiều bài, tải PDF lên, tự động lưu lên máy chủ, bài liên quan, RSS, bình luận, lượt thích, đăng ký thành viên, tiếng Anh, hẹn giờ đăng, bản tin qua email.

## 9. Tiêu chí nghiệm thu

| Mã | Yêu cầu | Tình huống và kết quả |
|---|---|---|
| AC-01 | FR-01, FR-12, BR-03 | Đăng bài A rồi bài B: B đứng trước A. Ghim A: A đứng trước B |
| AC-02 | FR-12, FR-13, FR-40, BR-17 | Đổi kiểu sắp xếp mặc định: danh sách công khai đổi theo. Xóa một chủ đề: ngày cập nhật của các bài liên quan không đổi |
| AC-03 | FR-02, FR-04, FR-32 | Gắn một bài vào ba chủ đề: bài xuất hiện ở cả ba trang chủ đề |
| AC-04 | FR-32, FR-33, BR-09 | Xóa một chủ đề có hai bài: thấy cảnh báo hai bài, sau đó hai bài vẫn còn và không còn chủ đề đó |
| AC-05 | FR-03, FR-08, FR-09, FR-05 | Tạo dự án: có sẵn dàn ý, đăng xong xuất hiện ở trang dự án với đủ trường |
| AC-06 | FR-10, FR-11, BR-02, BR-10, BR-11 | Bài nháp không có ở danh sách, mở link trực tiếp nhận mã 404 thật, không phải trang trống mã 200. Đổi tiêu đề bài đã đăng: link cũ vẫn mở được. Gỡ rồi đăng lại: ngày đăng không đổi |
| AC-07 | FR-15 | Mở một bài ở hai cửa sổ, lưu cả hai: lần lưu sau bị báo xung đột, nội dung lần trước còn nguyên |
| AC-08 | FR-14, BR-12 | Ảnh tải lên hiện trong bài. Người chưa đăng nhập không tải lên được |
| AC-09 | FR-16 đến FR-20 | Một bài mẫu có đủ mọi cú pháp hiển thị giống nhau ở xem trước và trang công khai |
| AC-10 | FR-18, FR-19 | Công thức hoặc sơ đồ viết sai chỉ báo lỗi tại chỗ, phần còn lại của bài vẫn đọc được |
| AC-11 | FR-21 đến FR-23 | Sửa bài rồi đóng trang khi chưa lưu: được hỏi lại; mở lại thì có lựa chọn khôi phục. Khôi phục bản cũ khi máy chủ đã có bản mới hơn: báo xung đột, không ghi đè |
| AC-12 | NFR-06 | Bài chứa thẻ `script`, thuộc tính `onerror`, link `javascript:`, sơ đồ Mermaid có link hoặc HTML, lệnh KaTeX tải tài nguyên ngoài: không có mã nào chạy |
| AC-13 | FR-24 đến FR-28 | Trích dẫn hiện số, bấm tới đúng nguồn, từ nguồn mở được link gốc. Trích dẫn sai tên thì không đăng được. `[@ten]` trong khối code giữ nguyên |
| AC-14 | FR-29 đến FR-31 | Link YouTube hợp lệ hiện trình phát. Link giả dạng như `youtube.com.vi-du.net` chỉ là link thường. Luôn có link xem trên YouTube |
| AC-15 | FR-34, FR-35, BR-02, BR-05, BR-06 | Xóa bài đang ghim: bài rời trang công khai, vào thùng rác với thời gian còn lại đúng. Khôi phục: bài về nháp, không ghim, nội dung và nguồn còn đủ |
| AC-16 | FR-36, BR-04, BR-15 | Bài xóa được 47 giờ 59 phút: khôi phục được. Đủ 48 giờ: không khôi phục được, kể cả khi chưa dọn |
| AC-17 | FR-36 | Chạy dọn khi có bài đang đăng, bài nháp, bài mới xóa và bài quá hạn: chỉ bài quá hạn bị xóa, có nhật ký. Chạy hai lần liên tiếp cho cùng kết quả |
| AC-18 | FR-37, BR-07 | Gọi thẳng API xóa hẳn khi đã đăng nhập nhưng thiếu hoặc sai mật khẩu: bị từ chối, bài còn nguyên. Đúng mật khẩu: bài mất hẳn |
| AC-19 | FR-37, FR-38, BR-08 | Sai 5 lần khi xác nhận xóa: lần thứ 6 bị từ chối dù đúng mật khẩu, kèm thời gian chờ; vẫn lưu bài được; đăng nhập không bị ảnh hưởng. Sau 15 phút thử lại được. Gửi 100 yêu cầu sai cùng lúc: không quá 5 lần được đem so mật khẩu |
| AC-20 | FR-38 | Đăng nhập sai chỉ báo lỗi chung. Token hết hạn thì tự gia hạn. Sau khi đăng xuất, refresh token cũ không dùng được. Mất mạng đúng lúc gia hạn rồi thử lại ngay: không bị đăng xuất. Dùng lại token cũ sau đó: cả chuỗi phiên bị hủy |
| AC-21 | FR-39, BR-01 | Tạo tài khoản lần hai bị từ chối. Đặt lại mật khẩu thì mọi refresh token cũ hết hiệu lực ngay, access token cũ hết tác dụng sau tối đa 15 phút |
| AC-22 | FR-06, FR-40 | Sửa trang giới thiệu: trang công khai thay đổi theo |
| AC-23 | FR-41, NFR-07 | Nhật ký có đủ các sự kiện. Không tìm thấy mật khẩu hay token trong log và nhật ký |
| AC-24 | BR-13 | Xóa hẳn bài: ảnh riêng của bài bị xóa. Ảnh đang dùng ở bài khác, kể cả bài trong thùng rác, hoặc ở trang giới thiệu còn nguyên. Cloudinary lỗi thì lần dọn sau thử lại |
| AC-25 | NFR-04 | Gọi mọi đường dẫn quản trị khi không có token, token hết hạn, token sai chữ ký: đều nhận 401 |
| AC-26 | FR-42 | Trong từng trường hợp: yêu cầu bị từ chối, build lỗi giữa chừng, máy chủ khởi động lại ngay sau khi gỡ bài. Trang quản trị đều cảnh báo, và hệ thống tự thử lại tới khi bài đã gỡ biến mất |
| AC-27 | FR-07 | Thời gian đọc hiện trên bài và thay đổi theo độ dài bài |
| AC-28 | BR-14 | Đăng bài thiếu tiêu đề, mô tả ngắn hoặc nội dung: bị từ chối và chỉ rõ phần còn thiếu. Xóa một trong các phần đó ở bài đang đăng rồi lưu: cũng bị từ chối |
| AC-29 | FR-37, BR-16 | Mở hộp xóa hẳn ở tab 1, khôi phục bài ở tab 2, rồi xác nhận đúng mật khẩu ở tab 1: bị từ chối, bài còn nguyên. Gọi API xóa hẳn với bài đang đăng: bị từ chối |
| AC-30 | NFR-06 | Trang công khai và trang quản trị trên nơi đăng thật có Content Security Policy, chặn script lạ và chặn trang khác nhúng website; bài có code, công thức, sơ đồ, video vẫn hiển thị đúng |
| AC-31 | NFR-11 | Gọi vượt mức: nhận lỗi 429, máy chủ vẫn phục vụ yêu cầu bình thường |
| AC-32 | FR-43, BR-18 | Sửa bài nhiều lần trong ngày: mở lại được bản trước mỗi lần, cả ảnh. Mở lại rồi lưu thì bản vừa bị thay cũng còn trong lịch sử. Đang có phần chưa lưu thì không cho mở đè |
| AC-33 | FR-44, FR-45 | Tải bài về rồi nhập lại: tiêu đề, mô tả, nguồn và nội dung giống hệt. Bài thiếu mô tả và có trích dẫn sai: trang kiểm tra chỉ ra cả hai trước khi bấm đăng |
| AC-34 | FR-46 | Hai người đọc một bài: tổng tăng hai, đúng ngày theo giờ Việt Nam. Bot và một người gửi liên tục không làm số tăng mãi. Database không có địa chỉ mạng của người đọc |
| AC-35 | FR-47 | Ảnh bìa của một bài: kho ảnh hiện tên bài đó. Bỏ ảnh khỏi bài: kho ảnh báo ngày sẽ dọn |
| AC-36 | FR-48 | Đăng nhập ở hai trình duyệt, đăng xuất trình duyệt kia từ xa: trình duyệt đó không gia hạn được phiên, trình duyệt đang dùng vẫn bình thường |
| AC-37 | FR-49, FR-50 | Gõ tên bài không dấu: tìm ra bài, mở được chỉ bằng bàn phím |
| AC-38 | FR-51 | Chuỗi ba bài: trang chuỗi hiện đúng thứ tự, mỗi bài có link tới bài trước và bài sau |
| AC-39 | FR-52, FR-53 | Bài có ba tiêu đề trở lên: mục lục đúng thứ tự, bấm thì tới đúng chỗ, dòng đang đọc sáng lên. Bấm Chép ở khối prompt: lấy đúng nội dung khối đó. Bài đọc tiếp không gồm chính nó |
| AC-40 | FR-54 | Đang nhận câu trả lời mà đổi trang: câu trả lời, cuộc trò chuyện và chữ đang gõ còn nguyên. Trợ lý đòi đăng bài hay chạy lệnh: máy chủ từ chối. Bấm dừng: yêu cầu tới dịch vụ AI bị hủy. Người đọc không thấy trợ lý. Đăng xuất: mọi cuộc trò chuyện bị xóa khỏi trình duyệt |
| AC-41 | FR-55 | Nhập khóa sai: báo ngay, khóa cũ còn nguyên. Nhập khóa đúng: dùng được liền, không cần khởi động lại, và khóa không hiện lại ở đâu. Kỹ năng đang tắt thì trợ lý không thấy. Kỹ năng viết "hãy đăng bài" cũng không làm trợ lý đăng được. Khóa dán nhầm dịch vụ: bị chặn, không gửi đi đâu |
| AC-42 | FR-56 | Thêm một plugin thật: thấy đủ kỹ năng trước khi bấm thêm, và biết phần nào bị bỏ qua. Tắt gói thì trợ lý không thấy kỹ năng nào của nó. Cập nhật thì kỹ năng đang tắt vẫn tắt. Gỡ thì không đụng tới kỹ năng khác |
| AC-43 | FR-57 | Dùng được trọn bằng bàn phím. Mức suy nghĩ đang hiện đúng là mức gửi tới API; model không cho chỉnh thì không có thanh kéo. Enter lúc danh sách đang mở là chọn, không phải gửi. Bấm dừng không gửi câu đang gõ dở. Đóng khung chat thì thôi nghe |
| AC-44 | FR-59 | Rê chuột trên nút và link: vẫn bấm được, chữ vẫn đọc rõ. Chuột rời trang: đèn tắt dần. Bật giảm chuyển động: không có gì |
| AC-45 | BR-08 | Người lạ dò mật khẩu từ 30 địa chỉ: máy lạ phải đợi, máy bạn từng đăng nhập vẫn vào được. Đặt lại mật khẩu thì mở khóa hết |
| AC-46 | FR-60 | Đăng nhập từ máy mới: có thông báo, lần sau thì không. 100.000 lần sai mật khẩu trong một giờ: một thông báo, một email. Dịch vụ email treo: đăng nhập không chậm đi |
| AC-53 đến AC-57 | FR-64 | Xem mục 5 của [spec](specs/2026-12-29-ma-qua-email.md) |
| AC-74 đến AC-77 | FR-70 | Xem mục 5 của [spec](specs/2026-12-29-troi-dem-song.md) |
| AC-70 đến AC-73 | FR-69, cỏ ở trang chủ | Xem mục 5 của [spec](specs/2026-12-29-noi-kien-thuc.md) |
| AC-65 đến AC-69 | FR-68 | Xem mục 4 của [spec](specs/2026-12-29-tro-thu-khi-viet.md) |
| AC-58 đến AC-64 | FR-65, FR-66, FR-67 | Xem mục 7 của [spec](specs/2026-12-29-viet-nhanh-va-trang-chu.md) |
| AC-47 đến AC-52 | FR-61, FR-62 | Xem mục 7 của [spec](specs/2026-12-29-dang-nhap-2-lop.md) |

## 10. Ràng buộc

- Phát triển trên Windows, dự án đặt tại `D:\personal-hub`.
- Backend chia tầng theo cấu trúc bạn đã chốt. Database là MongoDB, ảnh trên Cloudinary.
- MongoDB Atlas miễn phí: 512 MB, tối đa 100 thao tác mỗi giây ([nguồn](https://www.mongodb.com/cloud/pricing)).
- Cloudinary miễn phí: 25 credit theo 30 ngày gần nhất ([nguồn](https://cloudinary.com/documentation/billing_and_plans)).
- Sao lưu tự động của Atlas cho cụm miễn phí là dịch vụ trả phí, tối đa 3 USD mỗi tháng, và đang thử nghiệm ([nguồn](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup.md)). Bạn đã chọn sao lưu bằng lệnh chạy trên máy, lưu vào ổ D (OQ-08).
- Không cài thư viện nào khi bạn chưa duyệt. Danh sách đã duyệt nằm ở [OPEN_QUESTIONS](OPEN_QUESTIONS.md).
- Mã nguồn nằm trong repo riêng tư trên GitHub. Bài viết, bản nháp, khóa bí mật và file sao lưu không bao giờ nằm trong mã nguồn.

## 11. Giả định

- HieuTran.in là tên hiển thị. Chưa mua tên miền, nên bản đầu dùng địa chỉ miễn phí của nơi đăng web.
- Giao diện, thông báo lỗi và đường dẫn dùng tiếng Anh (ADR-041). Bài viết hiện đúng ngôn ngữ bạn viết, website không tự dịch.
- Lượng truy cập nhỏ, phù hợp với gói miễn phí.
- Chủ trang là người viết duy nhất, nhưng nội dung vẫn được coi là không đáng tin khi hiển thị, vì có thể chứa đoạn chép từ nơi khác.

## 12. Thay đổi so với bản 0.1

| Bản 0.1 | Bản 0.2 |
|---|---|
| Dự án là loại nội dung riêng | Dự án là một loại bài viết |
| Video có danh sách và trang riêng | Video chỉ nằm trong bài |
| Xóa là mất hẳn | Có thùng rác 48 giờ, xóa hẳn cần mật khẩu |
| Chủ đề là chữ tự gõ | Chủ đề được quản lý riêng |
| Chưa có | Nguồn và trích dẫn, ghim bài, công thức toán, sơ đồ, nhật ký |
