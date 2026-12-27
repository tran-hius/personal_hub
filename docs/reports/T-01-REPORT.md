# T-01: Kết quả làm thử tạo sẵn trang

Ngày 27/12/2026. Chạy trên máy Linux 2 nhân, dữ liệu giả, máy chủ tĩnh tự viết để bắt chước nơi đăng web. **Chưa chạy gì trên Render.** Mã của bản thử đã bỏ, chỉ giữ báo cáo này.

## Kết luận đề xuất

**ADR-017: nên duyệt phương án C** (React Router, `ssr: false` và `prerender`), kèm bốn điều kiện: có một script build bọc bên ngoài để đọc và kiểm tra dữ liệu, chuyển script trong HTML ra file, trang 404 không chứa script, và Markdown chỉ xử lý lúc tạo trang. **ADR-018: Render hợp lý để thử tiếp nhưng chưa nên chốt.** Phần thử trên máy không thấy điểm nào loại Render, nhưng mã 404, tốc độ và địa chỉ mạng qua lớp chuyển tiếp chỉ biết được trên Render thật.

Người điều phối đã chạy lại độc lập phần mã 404, nội dung khi tắt JavaScript và chính sách bảo mật, kết quả khớp.

## Trả lời 9 câu hỏi

| # | Kết quả | Bằng chứng |
|---|---|---|
| 1. HTML khi tắt JavaScript | **Đạt** | Chromium tắt JavaScript, 3 bài: đúng title, description, og:title, og:image, đủ câu đầu và câu cuối. Bảng, code, công thức hiện sẵn. Sơ đồ hiện dạng mã nguồn vì Mermaid cần JavaScript |
| 2. Mã 404 | **Đạt trên máy chủ thử** | `/bai-viet/bai-nhap`, `/khong-co`, `/404`, `/administrator`: 404. `/admin`, `/admin/anything`, `/admin/articles/123/edit`: 200 và ứng dụng chạy. Bài nháp không nằm trong dữ liệu build nên giống link không tồn tại |
| 3. API lỗi khi build | **Đạt, nhưng chỉ khi có script bọc** | Xem bảng riêng bên dưới |
| 4. `contentVersion` | **Đạt** | API giả tăng số ở mỗi lần đọc. Có script bọc: đọc 1 lần, `/build-info.json` và trang chủ cùng là 43. Không có script bọc: API bị gọi 7 lần, nội dung có thể lẫn nhiều phiên bản |
| 5. Content Security Policy | **Đạt, không cần `'unsafe-inline'` cho script** | Xem phần riêng bên dưới |
| 6. Chuyển tiếp `/api` | **Cookie, body đạt. Địa chỉ mạng phụ thuộc số lớp proxy** | Cookie giữ nguyên HttpOnly, Secure, SameSite=Strict, `document.cookie` rỗng, chỉ gửi tới `/api/auth`, gửi form từ trang khác thì không kèm cookie. Body 90 KB và tiếng Việt đi qua đủ. Địa chỉ mạng: xem bên dưới |
| 7. Mermaid | **Chỉ tải ở bài cần** | JavaScript nén gzip. Cách đầu: bài thường 302 kB, bài có sơ đồ 965 kB. Sau khi tối ưu: **119 kB** và **335 kB** |
| 8. Công thức, sơ đồ sai | **Chỉ hỏng đúng chỗ đó** | Build vẫn thành công. Công thức sai hiện chữ đỏ, sơ đồ sai hiện thông báo kèm mã nguồn, phần sau vẫn hiển thị. Script, `onerror`, link `javascript:` và YouTube giả trong bài không chạy, không được nhúng |
| 9. Thời gian build | **3 bài: 4 đến 5 giây. 300 bài: 32 đến 39 giây** | Đọc file dữ liệu một lần rồi giữ trong bộ nhớ thì 300 bài còn khoảng **14,5 giây**. Cài thư viện từ đầu khoảng 5 giây. Đo trên máy này, không phải Render |

### Câu 3: API trả lỗi

"Giữ bản cũ" kiểm tra bằng mã băm toàn bộ thư mục đang chạy, trước và sau mỗi lần build.

| Tình huống | Chỉ dùng `react-router build` | Có script bọc |
|---|---|---|
| Lỗi 500, trả HTML, JSON bị cắt, sai cấu trúc | Dừng, mã thoát 1 | Dừng, mã thoát 1, giữ bản cũ |
| API tắt hẳn | Chưa thử | Dừng, mã thoát 1, giữ bản cũ |
| API lỗi giữa chừng | Dừng, mã thoát 1, để lại 2 file HTML dở | Không xảy ra, vì chỉ đọc một lần |
| **Một bài thiếu nội dung** | **Vẫn báo thành công** | Dừng, giữ bản cũ |
| **Danh sách thiếu bài** | **Vẫn báo thành công** | Dừng, nhờ so với `articleCount` |

Script cần làm: đọc một lần, kiểm tra mã 200, kiểm tra từng trường, so số bài, ghi ra file cho React Router dùng, build vào thư mục mới, chỉ đổi thư mục khi mọi bước xong. Bản thử có giới hạn chờ 120 giây nhưng **chưa có thử lại**. Bản thật cần thử lại vì API miễn phí có thể đang ngủ.

### Câu 5: chính sách đã chạy được

```text
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https://res.cloudinary.com data:; font-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
```

Trang chủ, ba bài và trang quản trị mẫu không có lỗi console hay vi phạm nào, nút bấm hoạt động. Script chèn thêm, script từ tên miền lạ và việc nhúng website vào trang khác đều bị chặn.

| Cách làm | Kết quả |
|---|---|
| Để nguyên HTML, `script-src 'self'` | 8 script bị chặn, trang không hoạt động, bài vẫn đọc được |
| **Chuyển script ra file (đề xuất)** | Chạy. Chính sách không đổi giữa các lần build |
| Mã băm trong header | Chạy. Mã đổi theo nội dung; 300 bài thì header dài khoảng 17 KB |
| Mã băm trong thẻ `<meta>` từng trang | Chạy. Header phải nới lỏng và `frame-ancestors` vẫn phải nằm ở header |
| Bỏ `'unsafe-inline'` ở style | Công thức vỡ bố cục, sơ đồ thành khối đen. |

Theo [tài liệu Render](https://render.com/docs/static-site-headers), header được đặt trong Dashboard, hoặc trong [render.yaml](https://render.com/docs/blueprint-spec). Vì vậy mã băm đổi theo từng lần build không hợp, còn chính sách cố định thì hợp.

Hai bẫy đã gặp:

- Chuyển script ra file mà giữ thuộc tính `async` thì React báo lỗi #418 và vẽ lại cả trang. Bỏ `async` là hết.
- Vite nhúng font nhỏ của KaTeX dạng `data:` nên bị chặn. Đặt `build.assetsInlineLimit: 0` là hết.

### Câu 6: địa chỉ mạng

Khách thật là `127.0.0.9`, tự khai giả `X-Forwarded-For: 6.6.6.6`.

| `trust proxy` | Qua 1 lớp proxy | Qua 2 lớp proxy |
|---|---|---|
| `false` | Địa chỉ proxy | Địa chỉ proxy |
| `1` | **Đúng** | Địa chỉ proxy, mọi khách trông như một |
| `2` | **Bị lừa** | **Đúng** |
| `true` | **Bị lừa** | **Bị lừa** |

Không được dùng `true`. Đặt thấp quá thì người lạ nhập sai 5 lần sẽ khóa cả bạn. Còn một rủi ro: nếu API có địa chỉ công khai riêng, gọi thẳng sẽ đi qua ít lớp hơn gọi qua website, nên có thể khai giả địa chỉ. Cần đo trên Render rồi mới chốt cách đếm ở ADR-034.

## Cần sửa trong ARCHITECTURE

1. **Mục 5 và 9:** `/snapshot` trả thêm `articleCount`. Lúc build chỉ đọc API một lần, qua script bọc, có thử lại.
2. **Mục 6:** Markdown của trang công khai được xử lý lúc tạo trang. Trình duyệt chỉ nhận HTML và phần nhỏ để vẽ sơ đồ. Trang quản trị dùng cùng bộ hiển thị cho phần xem trước.
3. **Mục 7.4:** ghi chính sách ở trên, việc chuyển script ra file, `assetsInlineLimit: 0`. Trang quản trị sẽ cần thêm địa chỉ tải ảnh Cloudinary, chưa thử.
4. **Mục 7.4:** Mermaid đặt `layout: "dagre"`. Mặc định của bản 12.4.1 tải thêm bộ ELK 462 kB dù sơ đồ đơn giản.
5. **Mục 9:** trang 404 là file `404.html` không có script. `/admin` và `/admin/*` đều phải chuyển về `__spa-fallback.html`.
6. **Mục 7.5 và ADR-034:** `trust proxy` là con số đo được, không phải `true`.
7. **Mục 1:** dùng `katex` 0.16.47, vì `rehype-katex` 7.0.1 yêu cầu 0.16. Chưa dùng được 0.19.

**ADR-033:** thứ tự lọc trước rồi mới tới YouTube, KaTeX và tô màu đã chạy đúng với các mẫu thử. Đây chưa phải bộ test bảo mật đầy đủ của AC-12.

## Còn phải kiểm tra trên Render

- [ ] Link lạ có trả đúng mã 404 cùng `404.html` không. Nhân viên Render có nói tới [file này](https://community.render.com/t/custom-404-error-page/746), nhưng tài liệu không ghi rõ mã trả về
- [ ] Quy tắc chuyển `/admin`, `/admin/*`, `/api/*`; `/bai-viet/ten-bai` có tự mở `index.html` không
- [ ] Header có áp dụng cho mọi trang, kể cả trang 404, không
- [ ] Cookie, body, các phương thức `POST`, `PATCH`, `DELETE` có đi qua chuyển tiếp thật không
- [ ] Số lớp proxy khi gọi qua website và khi gọi thẳng API
- [ ] Độ trễ của chuyển tiếp, và phản ứng khi API đang ngủ
- [ ] Build lỗi thì bản cũ còn chạy không; build có đợi được API thức dậy không
- [ ] Yêu cầu tạo lại trang (deploy hook), gộp nhiều lần, thời gian từ lúc bấm đến lúc hiện
- [ ] Số phút mỗi lần build, hạn mức phút và băng thông trong tài khoản
- [ ] Video YouTube thật. Ở đây YouTube bị chặn mạng nên chỉ chứng minh được chính sách cho phép khung nhúng
- [ ] Ảnh xem trước khi chia sẻ link trên Facebook, Zalo. Cũng chưa thử Firefox và Safari

**Về 500 phút mỗi tháng:** nếu mỗi lần build trên Render mất 2 phút thì được khoảng 250 lần một tháng. Con số 2 phút là giả định, cần đo.

## Phiên bản đã dùng

Node.js 24.12.0 (máy có sẵn 22.24.0, đã đổi qua `npx`), pnpm 11.1.3, bật chặn gói phát hành dưới 14 ngày cho cả gói phụ thuộc.

react và react-dom 19.3.1, react-router, @react-router/dev và @react-router/node 8.5.4, vite 8.4.2, typescript 7.0.2, tailwindcss và @tailwindcss/vite 4.3.5, @tanstack/react-query 5.108.7, react-markdown 10.1.0, remark-gfm 4.0.1, remark-math 6.0.0, rehype-sanitize 6.0.0, rehype-highlight 7.0.2, rehype-katex 7.0.1, katex 0.16.47, mermaid 12.4.1, express 5.3.0.

**Ngoài danh sách đã duyệt:**

- `@types/react` 19.3.3, `@types/react-dom` 19.3.0, `@types/node` 26.6.12: gói kiểu dữ liệu cho TypeScript.
- `isbot` 5.2.5: mình có khai báo trực tiếp, nhưng thử lại thì không cần. `@react-router/node` cũng vậy. `@react-router/dev` tự kéo cả hai theo.
- `highlight.js`: **không** cài thêm. Muốn dùng bộ màu có sẵn thì phải khai báo gói này và cần bạn duyệt. Bản thử tự viết vài dòng CSS.
