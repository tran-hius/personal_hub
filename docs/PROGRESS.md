# PROGRESS: Tiến độ dự án

Cập nhật: 29/12/2026

## Giai đoạn hiện tại

M5 (trang công khai) và phần chuẩn bị của M6 đã làm xong trên máy mình. **Chờ bạn chạy thử trên Windows**, rồi tự tạo tài khoản và đưa lên mạng theo [OPERATIONS](OPERATIONS.md).

## Đã xong

| Giai đoạn | Kết quả |
|---|---|
| M0 Chuẩn bị | Tài liệu, T-01 đến T-04, T-21 |
| M1 Nền backend | T-38, T-05, T-06, T-07 |
| M2 Bảo mật | T-08 đến T-12. Bạn xác nhận `pnpm check` và `pnpm test:db` đạt trên Windows |
| M3 Nội dung | T-13 đến T-20. `pnpm check` đạt trên Windows |
| M4 Trang quản trị | T-22 đến T-28. `pnpm check` đạt trên Windows với bản đầu của giao diện |

## Chờ bạn chạy thử

| Task | Kết quả |
|---|---|
| T-39 đến T-44 (M4b) | Dashboard xanh đêm, lịch sử bài, lượt xem, kho ảnh, nhật ký, thanh công cụ, Ctrl+K |
| T-29, T-31 | Trang chủ, bài viết, dự án, chủ đề, giới thiệu |
| Sửa theo góp ý 27/12 | Trang chủ có slogan, lời giới thiệu, bài và dự án gần đây, nền sao bay theo thanh cuộn. Menu luôn đủ mục. Dashboard luôn hiện biểu đồ, thêm biểu đồ bài đăng theo tháng. Khung chờ và vạch chạy khi tải. Ô chọn dùng Radix thay cho ô mặc định của trình duyệt |
| shadcn gốc | Trước đây phần vỏ là tự viết dù ADR-039 ghi shadcn. Nay `components/ui/` là mã gốc của shadcn, biểu đồ dùng recharts |
| Trang đọc bài | Mục lục, vạch tiến độ, hộp ghi chú, thẻ so sánh, prompt có nút Chép, chú thích ảnh, bài đọc tiếp |
| Trang chủ theo Scroll Craft | Rời mặt đất bay lên trời, bài viết gần đây, trở về. Bản đồ sao đã bỏ theo yêu cầu của bạn. Không dùng bộ máy cuộn của skill mà viết riêng bằng React và CSS cho nhẹ. Đã thử với 1, 4 và 14 bài, máy tính và khung hình điện thoại, chưa thử trên điện thoại thật |
| Tiếng Anh | Toàn bộ chữ trên website và trang quản trị, ngày tháng, thông báo lỗi, đường dẫn (`/posts`, `/projects`, `/topics`, `/about`). Bỏ nút Tìm bài, menu nằm bên phải. Trang `/search` vẫn còn, hiện chỉ có link từ trang 404. Đầu trang chủ có thêm nhóm "Areas of interest", sau dãy đồi có ba đỉnh núi xa |
| Tranh trang About | Cậu bé quàng khăn đỏ ngồi đọc sách, file `apps/web/src/features/about/reading-boy.svg` |
| Chuyển trang | Trang cũ mờ đi 0,18 giây, trang mới hiện lên 0,42 giây, tiêu đề trước. Trời sao và menu đứng yên. Viết bằng CSS và middleware của React Router, không thêm thư viện. Xem ADR-042 |
| Khu rừng chung | Năm địa điểm sau các trang Posts, Projects, Topics, Series, About. Đã đo độ tương phản của chữ trên từng cảnh. Xem ADR-043 |
| Logo | Cuốn sách mở tạo thành hai ngọn núi, ngôi sao mọc ở giữa. Bản dùng trên web ở `apps/web/src/brand/`, đủ các bản khác ở `docs/brand/` |
| Bài gần đây ở trang chủ | Danh sách kiểu báo chí, chỉ có chữ: chủ đề, ngày đăng, thời gian đọc, tiêu đề lớn, đoạn tóm tắt, link Read more. Hiện 5 bài. File `apps/web/src/features/home/recent-posts.tsx` |
| Trang đăng nhập | Tranh căn phòng học trong nhà gỗ bên trái (55%), form bên phải. Điện thoại chỉ giữ một dải tranh ngắn. Ô mật khẩu có nút hiện chữ. Phần xác thực không đổi. Tranh ở `apps/web/src/features/auth/study-room.svg` |
| Nhập file `.md` | Nút Import .md luôn hiện trên khung soạn. Dán hoặc kéo thả cả file vào bài trống cũng tự tách tiêu đề, mô tả và nguồn |
| Trợ lý viết bài | Khung chat nổi trên mọi trang quản trị. Trang công khai không có, bạn đổi tối 27/12. Tìm tin trên Hacker News, đọc nguồn, đưa bản nháp. Không tự lưu, không tự đăng. Đã qua review bảo mật độc lập, sửa đủ 10 điểm. Xem ADR-044 |
| Trang AI writer | Chọn Gemini hoặc Claude, mỗi bên có khóa và model riêng. Quản lý kỹ năng và plugin. Đã qua review độc lập, sửa đủ 10 điểm. Xem ADR-045 đến ADR-047 |
| Ô chat | Prompt Bar của React Bits: `@` chọn bài, `/` chọn kỹ năng, gửi kèm file chữ, đổi model, chỉnh mức suy nghĩ thật, nói thành chữ. Đã qua review độc lập trước khi lên mạng. Xem ADR-048, ADR-049 |
| Chân trang | Bỏ nút Pause animation theo yêu cầu. Nền tự đứng yên khi máy bật "giảm chuyển động" |
| T-30 | Trang đọc bài, gửi lượt xem mỗi bài một lần mỗi ngày, không tính máy của bạn |
| T-45 | Trang tìm kiếm, gõ không dấu vẫn ra |
| T-46 | Quản lý chuỗi bài, trang chuỗi, link bài trước và sau |
| T-32 | Tạo sẵn mọi trang, thẻ chia sẻ, sitemap, mã 404 thật |
| T-33 | Rà soát điện thoại và khả năng tiếp cận |
| T-34 | `Dockerfile` của API. Đã chạy từng bước của nó trong thư mục sạch, **chưa build được image thật** vì máy mình không có Docker |
| T-35 | Review bảo mật toàn hệ thống, kết quả ở dưới |
| T-36 | Ba luồng chính chạy trên bản tạo sẵn, có bật chính sách bảo mật như trên mạng |
| Trợ lý khi lên mạng | Câu hỏi gọi thẳng API, vì đường chuyển tiếp của Render giữ câu trả lời tới khi xong ([một dự án khác đã gặp](https://github.com/17thedevv/Giga/pull/37)). Đã thử với máy chủ trung gian giả làm đúng như vậy: các bước vẫn hiện dần. Xem ADR-050 |
| Menu điện thoại | Dưới 768 px, các mục nằm sau nút Menu theo hiệu ứng Staggered Menu của React Bits. Chạy cả ở trang 404 không có JavaScript. Xem ADR-052 |
| Ánh sáng theo chuột | Quầng sáng vàng ấm đi theo chuột, chín con đom đóm bay quanh. Trang đọc bài chỉ có quầng sáng mờ. Đã thử trên Chrome giả lập: bấm link, đổi trang, vào khung video, điện thoại, giảm chuyển động. Chưa có âm thanh. Xem ADR-053 |
| Bảo mật đợt 1 | Nhận đúng địa chỉ người gọi, ba lớp chống dò mật khẩu, trần chung cho API, khóa cho `/snapshot`, bộ test tấn công cố định. Xem ADR-054 và [SECURITY_PLAN](SECURITY_PLAN.md) |
| Bảo mật đợt 2 | Giám sát trong API, trang Security, số chưa đọc, dải đỏ, email tùy chọn. Đã thử trên Chrome thật với API chạy trên máy. Email mới thử với dịch vụ giả. Agent review tìm bảy điểm, đã sửa hết. Điểm mã phiên cũ bị báo nhầm khi mạng rớt thì chỉ sửa lời giải thích, vì nới thời gian cho phép sẽ làm phiên kém an toàn hơn. Xem ADR-056 |
| Đăng nhập 2 lớp, đổi mật khẩu trên web | Viết spec và kế hoạch trước, rồi viết test trước code. Đã thử cả luồng trên Chrome thật, mã QR quét từ ảnh chụp màn hình. Agent review tìm sáu điểm, trong đó hai điểm mức cao, đã sửa hết và có test. Mặc định tắt. Xem ADR-057 |
| Mã đăng nhập qua email | Lớp thứ hai không cần ứng dụng, hoặc dự phòng khi không có điện thoại. Đã thử trên Chrome thật với hộp thư giả, **chưa gửi email thật** vì chưa có khóa Resend. Agent review không tìm được cách lách, nhưng chỉ ra ba điểm mức vừa: kẻ biết mật khẩu làm hỏng được mã của chủ trang, làm hết hạn mức email trong ngày, và thử mật khẩu mà không để lại dấu vết. Đã sửa cả ba. Xem ADR-058 |
| Viết nhanh, trang chủ mới, đưa bài đi xa | Đợt 1, 2, 3 của [kế hoạch](plans/2026-12-29-big-update-noi-dung.md). Đã thử trên Chrome thật, gồm cả hai máy cùng sửa một bài. Agent review tìm 11 điểm, đã sửa hết và có test. Nặng nhất: hộp thoại xung đột bật lên giữa lúc gõ, bấm phím cách là mất phần đang viết. Xem ADR-059 |
| Trợ thủ khi viết | Đợt 4: gõ `/` để chèn, bôi đen nhờ AI, trang Board. Xem [spec](specs/2026-12-29-tro-thu-khi-viet.md) và ADR-060. Đã thử trên Chrome thật với AI giả, **chưa thử với AI thật** và chưa thử trên điện thoại thật. Agent review không thấy đường mất dữ liệu hay đăng nhầm, tìm 4 điểm vừa và 9 điểm nhỏ, đã sửa hết và có test. Nặng nhất: bấm Replace xong thì Ctrl+Z không ăn, và `/so sánh` không ra gì vì có khoảng trắng |
| Nối kiến thức | Đợt 5: gõ `[[` để nối bài, mục Mentioned in, từ điển thuật ngữ, tiến độ chuỗi bài. Xem [spec](specs/2026-12-29-noi-kien-thuc.md) và ADR-061. Đã thử trên Chrome thật ở máy tính, khung hình điện thoại và khi tắt JavaScript, **chưa thử trên điện thoại thật**. Agent review không thấy lỗi nặng, tìm hai điểm vừa và bảy điểm nhỏ. Đã sửa tám điểm. Điểm còn lại để nguyên: từ điển gần 1.800 cách viết sẽ làm việc tạo trang chậm vài giây |
| Trời đêm sống ở trang chủ | Parallax theo chuột (mỗi lớp dịch khác nhau, trên thuộc tính `translate` nên không đụng parallax cuộn), sao băng thưa trong canvas sao, sương xanh lạnh trôi ở chân núi. Giữ nguyên chữ, núi, cây, cậu bé, cỏ. Tắt trên điện thoại, cảm ứng và khi giảm chuyển động. Xem [spec](specs/2026-12-29-troi-dem-song.md) và ADR-062. Đã thử Chrome thật ở máy tính, điện thoại và giảm chuyển động; đo được từng lớp dịch đúng mức. Agent review đang chạy |
| Cỏ ở trang chủ | Vẽ lại theo cỏ trong tranh trang About: lá cong, mọc thành cụm, xen nhánh có lá. Bố cục, màu và chuyển động giữ nguyên. Cảnh cuối trang dùng lại nét vẽ của cảnh đầu để trang không nặng thêm nhiều |
| Thanh cuộn ở menu quản trị | Dùng ScrollArea của Radix, có sẵn trong `radix-ui` nên không thêm thư viện. Tên trang và nút đăng xuất đứng yên, chỉ menu cuộn |
| Gọi thẳng API | Code đã sẵn, tự bật khi API nằm dưới tên miền website. Đã đăng nhập, tải lại, đăng xuất trên Chrome thật với hai tên miền giả. Xem ADR-055 |
| Kiểm tra trên GitHub | Hai lần đẩy đầu bị đỏ vì ba test đo thời gian bằng đồng hồ, mà máy kiểm tra chậm. Nay đo bằng thời gian CPU |
| Tên miền | Web chạy ở `https://hieutrann.id.vn`, `www` tự chuyển về đó. `render.yaml` đã dùng địa chỉ này |
| CI/CD | GitHub kiểm tra mỗi lần đẩy code, đạt hết thì Render mới đưa lên. Phần `pnpm check` đã chạy đạt trong một bản sao sạch. Phần MongoDB thật và image Docker chờ lần chạy đầu trên GitHub. Xem ADR-051 |
| T-37 | `render.yaml`, lịch dọn, lệnh `pnpm check:online`, lệnh sao lưu và khôi phục, hướng dẫn vận hành. **Phần đưa lên mạng chờ bạn** |

File `chay-website.cmd` gom các bước cài, kiểm tra và chạy website vào một lần bấm. Đã thử các tình huống lỗi trên Linux với lệnh giả, **chưa chạy trên Windows**.

Trên Linux với Node.js 24.12.0, `pnpm check` đạt với 1.075 test (shared 167, API 590, web 318).

**Chưa thử được ở đây:** MongoDB thật (`pnpm test:db` có thêm test cho chuỗi bài, sao lưu và thiết lập cũ nhận trường mới), image Docker, Render, Atlas, Cloudinary, Windows, Safari, Firefox, trình đọc màn hình, bộ gõ Unikey.

## Review trước khi lên mạng (27/12/2026)

Một agent độc lập xem riêng phần thêm sau lần review bảo mật T-35: trợ lý viết bài, ô chat và phần đóng gói. Không có lỗi nghiêm trọng.

| Mức | Điểm | Xử lý |
|---|---|---|
| Cao | Trang độc xúi được trợ lý viết một ảnh có địa chỉ chứa nội dung bản nháp, và trình duyệt tự tải ảnh đó | Đã sửa. Khung chat không tải ảnh nào, và địa chỉ ảnh trong bài phải khớp tới hết |
| Trung bình | Bấm "Try again" thì mất chữ đang gõ dở và file đính kèm | Đã sửa |
| Trung bình | Image Docker tự chọn lại phiên bản thư viện, không theo `pnpm-lock.yaml` | Đã sửa. Mọi gói trong bản đóng gói đều có trong lockfile |
| Thấp | Link giấu dữ liệu trong đường dẫn vẫn bấm được | Đã sửa |
| Thấp | Tải lại trang khi câu trả lời chưa xong thì mất bản nháp vừa hiện | Đã sửa |
| Thấp | Đính kèm hai bài cùng tên thì chỉ còn một | Đã sửa |

Khi chạy thử còn thấy danh sách model tải hỏng một lần thì phải tải lại trang. Nay mở danh sách ra là thử lại.

**Chỉ thử được trên Render thật:** câu trả lời đi thẳng từ API, số lớp chuyển tiếp, build image Docker, Atlas, Cloudinary.

## Review M5

Hai agent độc lập: một người tìm lỗi trong code, một người rà soát điện thoại và khả năng tiếp cận.

| Mức | Điểm | Xử lý |
|---|---|---|
| Cao | Một bài rất nặng hoặc vài trăm bài dài làm việc tạo trang quá 10 giây và dừng, website không cập nhật được nữa | Đã sửa. Đã thử 400 bài dài cộng một bài 50.000 dòng: 55 giây |
| Cao | Chạy `pnpm check` có thể đưa bản website cũ đè lên bản mới trên máy | Đã sửa |
| Cao | Ở ô thêm bài vào chuỗi, bấm phím mũi tên là thêm luôn bài đầu tiên | Đã sửa. Chọn xong phải bấm nút |
| Cao | Bấm "Bài sau" bằng bàn phím thì vẫn đứng ở cuối trang mới | Đã sửa. Đứng ở tiêu đề của bài mới |
| Cao | Một từ dài trong tiêu đề làm cả trang cuộn ngang ở điện thoại | Đã sửa |
| Trung bình | Thay bản mới bị lỗi giữa chừng thì mất bản cũ | Đã sửa. Hỏng thì trả bản cũ về chỗ |
| Trung bình | Chỉ chọn được 100 bài sửa gần nhất khi thêm vào chuỗi | Đã sửa |
| Trung bình | Bảy điểm về bàn phím và menu trên điện thoại | Đã sửa cả |
| Thấp | 13 điểm nhỏ | Đã sửa cả |

## Review bảo mật toàn hệ thống (T-35)

Một agent độc lập, chạy thử tấn công thật vào API và website tạo sẵn. Không có lỗi nghiêm trọng hay mức cao. Không mã độc nào chạy được qua nội dung bài, và không đường dẫn quản trị nào mở được khi chưa đăng nhập.

| Mức | Điểm | Xử lý |
|---|---|---|
| Trung bình | Khôi phục bản sao lưu làm bài đã gỡ tự hiện ra lại | Đã sửa. Bài đang ẩn thì về nháp |
| Trung bình | Người lạ gửi địa chỉ giả rất dài làm cạn bộ nhớ máy chủ | Đã sửa |
| Trung bình | Hướng dẫn đo số lớp proxy chưa nói phải làm gì khi không thấy địa chỉ của mình | Đã viết lại mục 6 của [OPERATIONS](OPERATIONS.md) |
| Thấp | Năm điểm về giới hạn gọi, file sao lưu và lịch dọn | Đã sửa cả |

Có một cảnh báo mức thấp của KaTeX (GHSA-238p-pmpm-9mq7). Đã thử và không khai thác được ở đây. Chưa nâng cấp được vì `rehype-katex` còn yêu cầu bản cũ.


## Báo cáo chất lượng M5, M6

- **`pnpm quality`:** 2 cảnh báo, đều vì thư viện bắt buộc hàm có bốn tham số (Express, React Router).
- **Trách nhiệm quá rộng:** không có. Việc tạo trang tách thành đọc nội dung, chạy React Router, hoàn thiện file và quy tắc của nơi đăng web.
- **Phức tạp bất thường:** không có file nào trên 200 dòng.
- **Trùng lặp:** đã gộp cách tạo slug của chủ đề và chuỗi bài, và cách bỏ dấu của Ctrl+K và trang tìm kiếm.
- **Chỗ phải để ý khi nâng cấp React Router:** `allow-slow-pages.ts` đổi giới hạn 10 giây của thư viện, vì thư viện chưa cho chỉnh số này.
- **Thư viện mới:** không có.

## Review M4

Hai agent độc lập, một người tìm cách làm mất bài, một người kiểm tra bảo mật và khả năng dùng bằng bàn phím. Không ai chạy được mã độc qua nội dung bài.

| Mức | Điểm | Xử lý |
|---|---|---|
| Nghiêm trọng | Mất mạng, bấm xóa hẳn rồi Hủy, có mạng lại thì bài vẫn bị xóa | Đã sửa. Mất mạng thì báo lỗi ngay, đã gửi rồi thì khóa nút Hủy |
| Cao | Hàng nghìn ký hiệu lồng nhau làm trắng cả trang quản trị và không mở lại được bài | Đã sửa. Chỉ phần xem trước báo lỗi |
| Cao | Hai cửa sổ dùng chung một bản lưu tạm, bên này lưu thì xóa phần viết dở của bên kia | Đã sửa |
| Cao | Hộp thoại rời trang hứa giữ bài dù trình duyệt không lưu tạm được | Đã sửa |
| Cao | Ghim hoặc gỡ bài thì phần đang viết dở bị đưa ra công khai | Đã sửa |
| Cao | Chủ đề bị xóa làm bài đang viết không lưu được | Đã sửa |
| Cao | Toàn màn hình che mất lỗi lưu | Đã sửa |
| Cao | Sơ đồ Mermaid tải được ảnh từ trang lạ | Đã sửa |
| Cao | Đóng hộp thoại xong thì bàn phím mất chỗ đứng | Đã sửa |
| Trung bình | 14 điểm về lưu đè, Ctrl+Z, đăng xuất, tốc độ gõ, báo trạng thái trang công khai | Đã sửa cả |
| Thấp | 11 điểm nhỏ | Đã sửa tám. Ba điểm còn lại ở dưới |

Cố ý cài 18 lỗi vào code để thử test: 17 lỗi bị bắt ngay, chỗ bị lọt đã được bổ sung test.

**Còn lại:**

- Một đoạn dán gồm hàng chục nghìn ký hiệu đậm, nghiêng hoặc `>` liền nhau vẫn làm trang đứng khá lâu. Chỉ bạn mới gây ra được.
- Máy chủ vẫn cho đăng bài lồng nhau hàng nghìn tầng mà trang web không hiển thị được. Từ M5, bài đó chỉ hiện thông báo, không làm hỏng lần tạo trang công khai.
- Xem trước hiện cả ảnh từ tài khoản Cloudinary của người khác, nhưng máy chủ không cho đăng.
- Đăng xuất ở một tab thì tab khác còn dùng được tối đa 15 phút, như đã ghi ở mục 7.1 của [ARCHITECTURE](ARCHITECTURE.md).
- Vài cách viết trích dẫn rất hiếm, như `www.a.vn[@b]`, được đánh số khác với máy chủ.

## M4b: chức năng lấy từ dự án the-margin

Đã làm: dashboard xanh đêm cho cả website, trang tổng quan, lịch sử bài, lượt xem, kho ảnh, nhật ký và thiết bị đang đăng nhập, thanh công cụ và file `.md`, kiểm tra trước khi đăng, Ctrl+K. `pnpm check` đạt 542 test (shared 138, API 276, web 128).

Một agent độc lập review phần này. Các lỗi mức cao và trung bình đã sửa cả:

| Mức | Điểm | Xử lý |
|---|---|---|
| Cao | Chọn "Lưu đè" thì bản của cửa sổ kia không vào lịch sử | Đã sửa. Mọi lần lưu đều cất bản trước nó |
| Trung bình | Lưu hai lần trong 10 phút thì mất bản ở giữa | Đã sửa cùng điểm trên |
| Trung bình | Mở lại bản cũ nhất rồi lưu thì bản đó có thể mất hẳn | Đã sửa. Bỏ bớt bản nằm sát nhau, không bỏ bản cũ nhất |
| Trung bình | Đóng hộp nhập file khi file còn đang đọc thì vẫn đè lên bài | Đã sửa |
| Trung bình | Bấm Enter nhiều lần trong bảng lệnh tạo ra nhiều bài trống | Đã sửa |
| Trung bình | Thiết bị vừa bị đăng xuất từ xa đăng xuất ngược được chủ trang | Đã sửa |
| Trung bình | Bịa tên trang giới thiệu làm số liệu thật không được đếm | Đã sửa |
| Trung bình | Bộ đếm lượt xem chiếm bộ nhớ dần trong ngày | Đã sửa, có giới hạn |
| Trung bình | Vài loại sơ đồ khó đọc trên nền tối | Đã sửa, đã xem lại tám loại |
| Thấp | Bảy điểm nhỏ | Đã sửa sáu. Còn lượt xem tới đúng lúc xóa hẳn bài có thể để lại một dòng thừa |

## Báo cáo chất lượng M4

- **`pnpm quality`:** 1 cảnh báo, giống các đợt trước, do Express bắt buộc.
- **Trách nhiệm quá rộng:** không có. Trình soạn được tách thành trạng thái bài, bản lưu tạm, lưu bài và phần hiển thị.
- **Phức tạp bất thường:** không có file nào vượt ngưỡng cảnh báo.
- **Trùng lặp hoặc sai tầng:** bài viết và trang giới thiệu dùng chung phần so sánh thay đổi. Mọi request đi qua `services/`.
- **Đề xuất refactor:** chưa cần.

## Chờ bạn

Xem mục 1 của [OPEN_QUESTIONS](OPEN_QUESTIONS.md).

## Bước tiếp theo

1. Bạn bấm đúp `chay-website.cmd`, đợi trình duyệt tự mở rồi dùng thử.
2. Thử sao lưu và khôi phục trên máy.
3. Làm theo [OPERATIONS](OPERATIONS.md) từ mục 1.
