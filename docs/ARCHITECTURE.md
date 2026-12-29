# ARCHITECTURE: Kiến trúc hệ thống

- Phiên bản: 1.5, ngày 27/12/2026
- Trạng thái: **đã duyệt ngày 27/12/2026**, gồm ADR-017 và ADR-018. Cách làm trang công khai dựa trên kết quả thử [T-01](reports/T-01-REPORT.md)
- Yêu cầu: [PRODUCT_SPEC](PRODUCT_SPEC.md). Dữ liệu và ERD: [DATABASE_DESIGN](DATABASE_DESIGN.md). Lý do: [DECISIONS](DECISIONS.md)

**[Đã duyệt]** là có hiệu lực.

## 1. Công nghệ

| Phần | Lựa chọn | Trạng thái |
|---|---|---|
| Monorepo | Turborepo, pnpm | [Đã duyệt] ADR-001, ADR-010 |
| Backend | Node.js, TypeScript, Express, REST | [Đã duyệt] ADR-002, ADR-014 |
| Database | MongoDB, driver chính thức `mongodb` | [Đã duyệt] ADR-004, ADR-015 |
| Validation | Zod | [Đã duyệt] ADR-016 |
| Mật khẩu, token | Argon2id, `jose` | [Đã duyệt] ADR-022 |
| Frontend | React, Vite, TypeScript | [Đã duyệt] ADR-003 |
| Chuyển trang, dữ liệu, giao diện | React Router, TanStack Query, Tailwind CSS | [Đã duyệt] ADR-020 |
| Thành phần giao diện, phông chữ | shadcn (trên Radix UI), biểu đồ shadcn (trên recharts), Source Serif 4, Be Vietnam Pro | [Đã duyệt] ADR-039, ADR-040 |
| Trình soạn bài | CodeMirror 6 | [Đã duyệt] ADR-030 |
| Hiển thị bài | react-markdown, remark-gfm, remark-math, rehype-sanitize, rehype-highlight, rehype-katex (KaTeX), Mermaid | [Đã duyệt] ADR-030 |
| Ảnh, video | Cloudinary, link YouTube | [Đã duyệt] ADR-005, ADR-006 |
| Cách tạo trang công khai | Tạo sẵn HTML | [Duyệt để thử] ADR-017 |
| Nơi đăng web | Render: trang tĩnh và API | [Duyệt để thử] ADR-018 |
| Test, lint, log | Xem ADR-021 | [Đã duyệt] ADR-021 |
| Thư viện phụ trợ | Xem ADR-035 | [Đã duyệt] ADR-035 |

**Phần dùng chung `packages/shared`:** luôn dịch lại, không lấy từ bộ nhớ đệm của Turborepo, và ở chế độ `dev` thì dịch xong mới bật theo dõi. Trước đây hai tiến trình ghi cùng lúc vào `dist`, và bộ nhớ đệm từng lưu lại một file rỗng.

**Phiên bản [Đã duyệt]:** chỉ dùng bản đã phát hành ít nhất 14 ngày và khóa phiên bản trong lockfile. Ví dụ `mongodb` 8.0.0 vừa ra ngày 26/12/2026 nên chưa dùng ngay. Máy bạn có Node.js 24.12.0, đủ mới để dùng Argon2 có sẵn (từ 24.7, [nguồn](https://nodejs.org/en/blog/release/v24.7.0)), nên không cần gói `argon2`. pnpm 11.1.3, Docker 29.4. Hai chỗ chưa dùng được bản mới nhất: `katex` ở nhánh 0.16 vì `rehype-katex` yêu cầu, TypeScript 6.0.3 vì `typescript-eslint` chưa hỗ trợ bản mới hơn.

## 2. Tổng thể

```mermaid
flowchart LR
    R[Người đọc] --> S[Trang công khai<br/>HTML tạo sẵn]
    R --> C[Cloudinary: ảnh]
    R --> Y[YouTube: video]
    O[Chủ trang] --> A[Trang quản trị<br/>React]
    A -->|/api, cùng tên miền| B[Backend<br/>Express]
    A -->|ảnh có chữ ký| C
    B --> M[(MongoDB)]
    B -->|xóa ảnh| C
    B -->|yêu cầu tạo lại| H[Nơi đăng web]
    H -->|đọc bài đã đăng| B
    H --> S
    J[Lịch bên ngoài] -->|dọn thùng rác| B
```

Người đọc không phụ thuộc vào backend. Máy chủ miễn phí có ngủ thì bài vẫn mở được.

## 3. Cấu trúc monorepo

```text
personal-hub/
├─ apps/
│  ├─ web/          trang công khai và trang quản trị
│  └─ api/          backend
├─ packages/
│  ├─ shared/       kiểu dữ liệu, quy tắc Zod, phân tích Markdown
│  └─ config/       cấu hình TypeScript, lint
├─ docs/
├─ docker-compose.yml
├─ pnpm-workspace.yaml
└─ turbo.json
```

Cấu trúc này **[Đã duyệt]** ở ADR-011. Phần phân tích Markdown trong `shared` là **[Đã duyệt]**: backend cần nó để kiểm tra trích dẫn trước khi đăng, web cần nó để báo lỗi khi đang viết.

## 4. Backend

### 4.1 Các tầng [Đã duyệt]

```text
apps/api/src/
├─ config/         biến môi trường, log, kết nối MongoDB
├─ types/          kiểu dữ liệu nội bộ
├─ interfaces/     hợp đồng của repository và dịch vụ ngoài
├─ utils/          hàm thuần, không chứa nghiệp vụ
├─ middlewares/    token, validation, xử lý lỗi, giới hạn số lần
├─ validates/      quy tắc của từng request
├─ entities/       đối tượng nghiệp vụ và quy tắc chuyển trạng thái
├─ controllers/    đọc request, gọi service, trả response
├─ services/       nghiệp vụ
├─ repositories/   mọi truy cập ra ngoài: MongoDB, Cloudinary, nơi đăng web
├─ routes/         khai báo đường dẫn
├─ container.ts    nơi duy nhất tạo service
├─ app.ts          lắp middleware và route
├─ server.ts       chạy máy chủ
└─ account-cli.ts  lệnh tạo tài khoản, đặt lại mật khẩu
```

Luồng: `routes → middlewares → controllers → services → repositories → MongoDB`.

### 4.2 Các service [Đã duyệt]

| Service | Trách nhiệm |
|---|---|
| `ArticleService` | Tạo, đọc, sửa bài |
| `PublishingService` | Đăng, gỡ, ghim |
| `PublishCheckService` | Điều kiện để đăng một bài |
| `ArticleChangeService` | Đường duy nhất để thay đổi một bài: chống ghi đè, báo trang công khai, ghi nhật ký |
| `ArticleSlugService`, `ArticleViewService` | Tạo slug; dựng bài cho trang quản trị |
| `TopicService`, `SeriesService` | Quản lý chủ đề và chuỗi bài |
| `RevisionService` | Lịch sử của bài |
| `StatsService`, `DeviceSessionService`, `MediaLibraryService` | Lượt xem; thiết bị đang đăng nhập; kho ảnh |
| `TrashService` | Đưa vào thùng rác, khôi phục, xóa hẳn |
| `ArticlePurgeService` | Xóa hẳn một bài, dùng chung cho xóa bằng tay và dọn tự động |
| `CleanupService` | Dọn bài quá hạn và ảnh chờ xóa |
| `MediaService` | Cấp chữ ký tải ảnh, xác nhận ảnh |
| `MediaLinkService` | Biết ảnh nào đang được dùng, đánh dấu ảnh chờ xóa |
| `AuthService` | Đăng nhập, gia hạn, đăng xuất |
| `SessionService` | Vòng đời của refresh token |
| `AccessTokenService` | Ký và kiểm tra access token |
| `AccountService` | Tạo tài khoản, đặt lại mật khẩu |
| `HealthService` | Tình trạng máy chủ và database |
| `PasswordCheckService` | So mật khẩu, dùng chung cho đăng nhập và xóa hẳn. Người lạ và người đã được nhận ra xếp hai hàng riêng |
| `PasswordGuard` | Quyết định ai còn được thử mật khẩu |
| `KnownDeviceService` | Nhận ra trình duyệt từng đăng nhập đúng |
| `SettingsService` | Trang giới thiệu, kiểu sắp xếp |
| `ContentChangeService` | Chạy transaction, tăng `contentVersion` khi người đọc thấy khác đi |
| `SiteBuildService` | Yêu cầu tạo lại trang công khai, theo dõi kết quả |
| `SnapshotService`, `PublicContentService` | Bản nội dung công khai dùng chung; trả lời API công khai |
| `AuditService` | Ghi nhật ký |
| `AssistantService` | Hỏi model, cho model dùng công cụ, trả lời theo từng phần |
| `Toolbox` (`services/news-writing/`) | Cửa duy nhất để trợ lý chạm vào hệ thống. Giữ danh sách sáu công cụ được phép và kiểm tra phiên ở mỗi lần gọi |
| `AssistantKeyService`, `SkillService`, `PluginService` | Dịch vụ đang dùng, khóa đã mã hóa và model của từng dịch vụ; các kỹ năng; các plugin |


### 4.3 Quy tắc phụ thuộc

| Tầng | Được dùng | Không được dùng |
|---|---|---|
| `routes` | controllers, middlewares, validates | services, repositories |
| `controllers` | services, types | repositories, MongoDB |
| `services` | entities, interfaces, utils, types | Express, MongoDB, controllers |
| `repositories` | entities, interfaces, types, MongoDB | services, controllers |
| `entities` | types, utils | Mọi tầng còn lại |
| `middlewares` | interfaces, utils, types | Mọi tầng còn lại |
| `validates`, `config` | utils, types | Mọi tầng còn lại |
| `interfaces` | entities, types | Mọi tầng còn lại |
| `utils` | types | Mọi tầng còn lại |
| `types` | Không tầng nào | Mọi tầng còn lại |

- Mọi tầng đều dùng được `packages/shared`. Chỉ `repositories` và `config` được import `mongodb`.

- Service nhận repository qua constructor. Việc lắp ráp làm bằng tay trong `container.ts`, dùng chung cho máy chủ, dòng lệnh và test, không dùng thư viện DI.
- Transaction bắt đầu ở service qua một interface, service không biết đó là MongoDB.
- `apps/web` và `apps/api` không import lẫn nhau.
- Lint kiểm tra các quy tắc này. Giới hạn: import vòng giữa các tầng bị chặn, nhưng hai file import vòng nhau trong cùng một tầng thì lint chưa phát hiện được.

## 5. API [Đã duyệt]

Bảng này chỉ để nhìn tổng thể. Kiểu dữ liệu, mã lỗi và quy ước nằm ở [API_CONTRACT](API_CONTRACT.md), đó là bản chuẩn.

| Nhóm | Đường dẫn | Quyền |
|---|---|---|
| Sức khỏe | `GET /api/health` | Công khai |
| Công khai | `GET /api/public/articles`, `/articles/:slug`, `/topics`, `/site`, `/snapshot` (toàn bộ nội dung và `articleCount`, cho lúc tạo trang) | Công khai, chỉ bài đã đăng |
| Đăng nhập | `POST /api/auth/login`, `/refresh`, `/logout` | Mục 7 |
| Bài | `GET`, `POST /api/admin/articles`; `GET`, `PATCH /api/admin/articles/:id` | Access token |
| Trạng thái bài | `POST /api/admin/articles/:id/publish`, `/unpublish`, `/pin`, `/unpin`, `/trash` | Access token |
| Thùng rác | `GET /api/admin/trash`; `POST /api/admin/trash/:id/restore` | Access token |
| Xóa hẳn | `POST /api/admin/trash/:id/purge`, kèm mật khẩu trong body | Access token và mật khẩu |
| Chủ đề | `GET`, `POST /api/admin/topics`; `PATCH`, `DELETE /api/admin/topics/:id`; `PUT /api/admin/topics/order` | Access token |
| Chuỗi bài | `GET`, `POST /api/admin/series`; `PATCH`, `DELETE /api/admin/series/:id` | Access token |
| Ảnh | `POST /api/admin/media/signature`, `POST /api/admin/media/:id/confirm` | Access token |
| Thiết lập | `GET`, `PATCH /api/admin/settings` | Access token |
| Trang công khai | `GET /api/admin/site-build`, `POST /api/admin/site-build` | Access token |
| Trợ lý | `GET /api/admin/assistant`, `POST /api/admin/assistant/messages` | Access token, và phiên còn đăng nhập ở mỗi lần hỏi model hay dùng công cụ |
| Thiết lập trợ lý | `GET /api/admin/assistant/settings` và các đường dẫn con | Access token |
| Dọn | `POST /api/internal/cleanup` | Khóa riêng, không dùng token của chủ trang |

- Xóa hẳn dùng `POST` có body, để mật khẩu không bao giờ nằm trong đường dẫn hay log truy cập.
- Mọi API công khai trả lời từ một bản nội dung chung do `SnapshotService` giữ trong bộ nhớ tới khi `contentVersion` đổi. Bản này chỉ đọc bài đã đăng, nên bài nháp không lọt ra. Gọi dồn dập cũng không làm quá tải database hay bộ nhớ.
- Schema Zod của hợp đồng nằm trong `packages/shared/src/contracts/`, mỗi nhóm một file. `validates/` dùng lại các schema này, không viết lại.

## 6. Frontend [Đã duyệt]

```text
apps/web/src/
├─ root.tsx      khung chung của mọi trang
├─ routes.ts     khai báo đường dẫn trang
├─ entry.server.tsx  dựng HTML lúc tạo sẵn
├─ pages/        public/, admin/ và files/ (sitemap, robots, danh sách để tìm kiếm, số phiên bản)
├─ features/     site, reading, ideas, board, glossary, search,
│                 sao băng, parallax chuột và sương ở home; canvas sao ở starfield, series, dashboard, stats, activity, command, articles, editor, markdown, references, media, topics, trash, settings, auth
├─ components/   thành phần dùng lại; `ui/` là mã gốc của shadcn
├─ services/     gọi API, giữ access token
└─ styles/       Tailwind, màu, cỡ chữ; `article.css` là kiểu chữ của thân bài
```

- Cả website dùng một bộ màu xanh đêm trong `styles/app.css`. Thành phần không ghi màu trực tiếp, trừ sáu màu chấm chủ đề và màu của sơ đồ Mermaid.
- Trang chỉ ghép các phần, logic nằm trong hook của từng `feature`.
- Mất mạng thì mọi thao tác báo lỗi ngay, không xếp hàng chờ tự gửi. Nhờ vậy một lần xóa hẳn đã bấm Hủy không thể chạy sau đó.
- Phần viết dở được giữ trong trình duyệt, mỗi cửa sổ một bản và chỉ gồm trường đã sửa. Đăng xuất thì hỏi trước rồi xóa hết các bản này.
- Khi lưu, trang chỉ gửi trường đã sửa. Gỡ và ghim không lưu phần đang viết dở.
- TanStack Query chỉ dùng cho trang quản trị. Trang công khai lấy dữ liệu và chuyển Markdown thành HTML ngay lúc tạo sẵn, nên người đọc không phải tải bộ xử lý Markdown. Bản thử giảm JavaScript của một bài thường từ 302 xuống 119 kB (đã nén).
- Trình soạn bài và Mermaid chỉ tải khi cần. Người đọc bài không có sơ đồ thì không tải Mermaid.
- `features/markdown` là bộ hiển thị duy nhất, dùng cho cả xem trước và trang công khai (FR-20).

## 7. Bảo mật

### 7.1 Phiên đăng nhập [Đã duyệt] ADR-008

| | Access token | Refresh token |
|---|---|---|
| Thời hạn | 15 phút | 7 ngày |
| Ở trình duyệt | Bộ nhớ của trang | Cookie `httpOnly` |
| Ở backend | Không lưu | Bản băm trong MongoDB |
| Khi đăng xuất | Tự hết hạn sau tối đa 15 phút | Bị hủy ngay |

### 7.2 Bảo vệ bổ sung [Đã duyệt] ADR-034

- Cookie có `Secure`, `SameSite=Strict`, chỉ gửi tới `/api/auth`. Các API này kiểm tra thêm header `Origin` để chống CSRF. API quản trị dùng header `Authorization`, không dùng cookie, nên không bị CSRF.
- Refresh token đã dùng mà xuất hiện lại thì hủy cả chuỗi phiên. Riêng token vừa được thay trong 30 giây gần nhất vẫn được chấp nhận, để mất mạng đúng lúc gia hạn không làm bạn bị đăng xuất.
- Việc đổi token là một lệnh nguyên tử, nên hai tab gia hạn cùng lúc không tạo ra hai chuỗi phiên.
- 7 ngày tính từ lần gia hạn gần nhất. Không dùng quá 7 ngày thì phải đăng nhập lại.
- Đặt lại mật khẩu hủy mọi refresh token. Access token cũ còn dùng được tối đa 15 phút, vì hệ thống không lưu access token.
- Đăng nhập đúng lúc đặt lại mật khẩu: trước khi mở phiên, máy chủ xác nhận lại mật khẩu vừa kiểm tra vẫn là mật khẩu hiện tại.
- Mật khẩu dài từ 12 đến 128 ký tự.

### 7.3 Kiểm tra lại mật khẩu khi xóa hẳn

1. Trang quản trị gửi mật khẩu cùng yêu cầu xóa, qua HTTPS.
2. `PasswordCheckService` **trừ trước một lượt thử** bằng một lệnh nguyên tử. Hết lượt hoặc đang bị chặn thì trả lỗi 429 kèm thời gian chờ, không so mật khẩu.
3. So mật khẩu với bản băm Argon2id.
4. Đúng: số đếm về 0 và xóa hẳn ngay trong cùng yêu cầu. Không cấp "quyền xóa" tạm thời để dùng lại.
5. Sai: lượt đã trừ không được trả lại. Sai lần thứ 5 thì chặn 15 phút.

Trừ lượt trước khi so mật khẩu là điểm quan trọng: nếu so trước rồi mới đếm, gửi 100 yêu cầu cùng lúc sẽ thử được cả 100 mật khẩu. Hết 15 phút chặn, hoặc 15 phút không có lần sai nào, thì số đếm bắt đầu lại từ 0. Mốc này kiểm tra trong truy vấn, không chờ TTL. Số đếm nằm trong MongoDB nên khởi động lại máy chủ không làm mất.

Xóa hẳn đếm theo tài khoản (**[Đã duyệt]**, OQ-05). Đăng nhập thì có ba lớp (ADR-054):

- **Từng địa chỉ lạ:** 5 lần sai, khóa lâu dần khi tái phạm.
- **Mọi thiết bị lạ cộng lại:** 30 lần, nên đổi địa chỉ liên tục cũng không thử thêm được.
- **Thiết bị quen:** đếm riêng, nên người lạ dò mật khẩu không khóa được bạn. Cách làm theo "device cookies" của OWASP. Mã có chữ ký của máy chủ, nên bước giới hạn số lần gọi nhận ra mã giả mà không cần đọc database.

Nơi duy nhất đọc địa chỉ người gọi là `identifyClient`. Trên mạng, nó chỉ tin header ghi trong `CLIENT_IP_HEADER`, tức là `CF-Connecting-IP` do Cloudflare đứng trước Render ghi. Header thiếu hoặc sai dạng thì đếm chung vào một khóa, không quay về địa chỉ của máy trung gian. Trước 28/12, API đếm theo số lớp chuyển tiếp, và đo trên web thật thấy một người bị đếm thành nhiều người. Địa chỉ mạng không được ghi vào log hay database, trừ khóa đếm trong `auth_attempts`, tự xóa sau tối đa hai ngày.

### 7.4 Hiển thị Markdown [Đã duyệt] ADR-033

Thứ tự xử lý:

```text
Markdown
  → remark-gfm, remark-math       đọc bảng, công thức
  → chuyển sang HTML              không bật HTML thô
  → rehype-sanitize               chỉ giữ thẻ và thuộc tính cho phép
  → trích dẫn, video YouTube      tạo từ dữ liệu đã kiểm tra
  → rehype-katex, rehype-highlight
  → React
```

Lọc phải đứng **trước** KaTeX và tô màu code, và cho phép đúng các class mà hai bước đó cần. Đây là cách tài liệu của [rehype-katex](https://www.npmjs.com/package/rehype-katex) hướng dẫn.

| Rủi ro | Biện pháp |
|---|---|
| HTML và script trong bài | Không dùng `rehype-raw`, có thêm lớp lọc |
| Link nguy hiểm | Chỉ cho `https`, `http`, `mailto`. Link ngoài có `rel="noopener noreferrer"` |
| Ảnh từ nơi lạ | Chỉ hiện ảnh từ Cloudinary. Máy chủ kiểm tra thêm đúng tài khoản của bạn trước khi cho đăng |
| YouTube giả | Tách mã video từ danh sách tên miền cho phép, tự dựng địa chỉ `youtube-nocookie.com`, không dùng link gốc để nhúng |
| KaTeX | Tắt `trust`, vì tùy chọn này cho phép lệnh tải tài nguyên ngoài ([nguồn](https://katex.org/docs/security)) |
| Mermaid | `securityLevel: strict`, tắt nhãn HTML, không cho bài tự đổi cấu hình. Sơ đồ được hiện dưới dạng ảnh SVG, nên trình duyệt không chạy script hay link bên trong. Sơ đồ dùng ảnh hay hình nền từ nơi khác bị từ chối trước khi vẽ, và vẽ quá 15 giây thì dừng. Từng có lỗ hổng chèn HTML ở bản 11.14.0 trở về trước ([nguồn](https://osv.dev/vulnerability/CVE-2026-41149)), nên phải dùng từ 11.15.0 và theo dõi cập nhật |
| Lọt qua mọi lớp trên | Content Security Policy: chặn script lạ, chỉ cho nhúng YouTube, không cho trang khác nhúng website |

Content Security Policy của các trang HTML phải đặt ở **nơi đăng trang tĩnh**, vì `helmet` chỉ tác động tới API. Trang tạo sẵn của React Router có script nằm trong HTML, còn KaTeX và Mermaid dùng style trong thẻ, nên chính sách phải tính tới các phần này. T-01 đã thử và chính sách này chạy được, không cần mở `'unsafe-inline'` cho script:

```text
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https://res.cloudinary.com data:; font-src 'self'; connect-src 'self' https://api.cloudinary.com https://hieutran-api.onrender.com; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
```

- Script nằm trong HTML được chuyển ra file ở bước build, và phải bỏ thuộc tính `async`, nếu không React báo lỗi và vẽ lại trang.
- `style-src` vẫn cần `'unsafe-inline'`, vì thiếu nó thì công thức và sơ đồ bị vỡ.
- Đặt `assetsInlineLimit: 0` trong Vite để font của KaTeX không bị nhúng dạng `data:` rồi bị chặn.
- Mermaid đặt `layout: "dagre"`, để không tải thêm bộ bố cục 462 kB.
- Trang quản trị cần thêm địa chỉ tải ảnh của Cloudinary, `https://api.cloudinary.com`. Đã chạy mọi luồng quản trị dưới chính sách này, với Cloudinary giả.
- Câu hỏi gửi trợ lý viết bài gọi thẳng địa chỉ API, vì đi qua website thì câu trả lời bị giữ lại tới khi xong (ADR-050). Khi địa chỉ API nằm dưới tên miền website, mọi việc khác cũng gọi thẳng, để API thấy đúng địa chỉ từng người (ADR-055). API chỉ mở cho đúng địa chỉ website, kể cả cookie, và `requireOrigin` vẫn chặn trang lạ. `/api/internal` và `/api/health` không mở.
- Chính sách và các quy tắc của nơi đăng web nằm ở hai chỗ: `render.yaml` cho Render, `apps/web/scripts/site-hosting.ts` cho bản chạy thử trên máy. Có test so hai chỗ này.

### 7.5 Giám sát

`SecurityMonitor.note(kind)` là cửa duy nhất để các phần khác báo chuyện bất thường. Nó không đợi, không ném lỗi, đếm trong bộ nhớ và chỉ ghi database khi đủ ngưỡng. Ngưỡng nằm ở `apps/api/src/entities/security-alert.ts`, lời giải thích nằm ở `packages/shared/src/alert-texts.ts` để trang quản trị và email dùng chung. Trang quản trị hỏi lại mỗi phút, bỏ máy 10 phút thì thôi hỏi để API còn ngủ được. Xem ADR-056.

### 7.6 Các rủi ro khác

| Rủi ro | Biện pháp |
|---|---|
| Chèn toán tử vào truy vấn MongoDB | Zod ép đúng kiểu, repository không nhận object thô từ request |
| Lộ mật khẩu, token qua log | Log lọc các trường nhạy cảm, có test riêng |
| Gọi dồn dập làm sập máy chủ | Giới hạn theo từng địa chỉ, và trần chung cho phần đọc bài với đếm lượt xem. Tối đa hai lần tính Argon2 cùng lúc, vì máy chủ miễn phí chỉ có 512 MB RAM |
| Dò mật khẩu từ nhiều địa chỉ | Ba lớp ở mục 7.3 |
| Tải toàn bộ nội dung liên tục để đốt băng thông | `/snapshot` cần khóa `BUILD_KEY`, chỉ nơi tạo trang có |
| Gửi nhiều body lớn để làm cạn bộ nhớ | Chỉ API cần body mới đọc body, và chỉ đọc sau khi đã qua kiểm tra trang gọi, giới hạn số lần gọi và access token |
| Gọi trộm API dọn | Khóa riêng `CLEANUP_KEY`, không được trùng khóa ký token. API này chỉ xóa được bài đã quá hạn, nên có lộ cũng không mất bài đang dùng |
| Lộ khóa bí mật | Mã nguồn có thể công khai, vì khóa chỉ nằm trong biến môi trường của máy và của nơi đăng web. File `.env` và thư mục sao lưu bị chặn khỏi Git. Thiếu biến thì máy chủ không khởi động |
| Tải ảnh trái phép | Chữ ký ngắn hạn, giới hạn loại file và dung lượng, máy chủ kiểm tra lại ảnh trước khi ghi nhận |
| Ảnh nhạy cảm còn mở được bằng link | Ảnh trên Cloudinary là công khai với ai có link, kể cả khi bài là nháp hay đã vào thùng rác. Xóa hẳn thì yêu cầu Cloudinary xóa cả bản lưu tạm |

## 8. Dọn thùng rác [Đã duyệt] ADR-031

Tính đúng đắn không phụ thuộc vào giờ chạy dọn. Bài quá 48 giờ bị coi là đã xóa ngay trong truy vấn, việc dọn chỉ giải phóng dữ liệu.

`CleanupService` chạy trong ba trường hợp:

1. Khi máy chủ khởi động, tức là cả khi vừa thức dậy.
2. Mỗi giờ trong lúc máy chủ đang thức.
3. Mỗi ngày một lần theo lịch của GitHub Actions, để có dọn cả khi không ai vào trang quản trị.

Lịch của GitHub có thể trễ, và với repo công khai sẽ tự tắt sau 60 ngày không hoạt động ([nguồn](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule)). Repo của dự án là riêng tư nên không bị tắt kiểu này, nhưng nó vẫn chỉ là lớp thứ ba: lịch có hỏng thì hai lớp đầu vẫn chạy.

Mỗi lần dọn: xóa từng bài quá hạn trong transaction, xóa ảnh không còn ai dùng, kiểm tra trang công khai đã đúng phiên bản chưa (mục 9), rồi ghi nhật ký. Trước khi gọi Cloudinary, kiểm tra lại lần nữa là không bài nào dùng ảnh đó. Chạy trùng nhau không gây hại.

## 9. Cập nhật trang công khai [Đã duyệt] ADR-017

1. Mỗi thay đổi người đọc nhìn thấy làm tăng `contentVersion`: đăng, sửa bài đã đăng, gỡ, xóa, ghim, đổi chủ đề, đổi thiết lập.
2. Số này tăng trong cùng transaction với thay đổi, nên không thể sửa xong mà quên báo.
3. Backend yêu cầu nơi đăng web tạo lại trang. Nhiều thay đổi sát nhau được gộp thành một lần.
4. Việc tạo trang chạy qua một script riêng: đọc `/snapshot` **đúng một lần**, có thử lại khi API đang ngủ, kiểm tra từng bài và so với `articleCount`, rồi mới gọi React Router. Sai ở bước nào thì dừng và giữ nguyên trang cũ. T-01 cho thấy nếu chỉ dùng lệnh build có sẵn, bài thiếu nội dung vẫn được báo là thành công.
5. Trang mới công bố số `contentVersion` của nó ở `/build-info.json`. **Số trong database khác số trên trang đang chạy** là dấu hiệu duy nhất cho biết còn việc chưa xong. So bằng "khác" chứ không phải "lớn hơn", vì sau khi khôi phục từ bản sao lưu, số trong database có thể nhỏ hơn. Không dựa vào việc đã gửi yêu cầu hay chưa.
6. Dấu hiệu này được kiểm tra khi máy chủ khởi động, mỗi giờ và trong mỗi lần dọn. Còn lệch thì yêu cầu tạo lại. Lệch quá 15 phút thì trang quản trị cảnh báo (FR-42).

**Các bước của `apps/web/scripts/build-site.ts`:**

1. Đọc `/snapshot` một lần, thử lại tối đa bốn lần khi API chưa trả lời. Kiểm tra bằng schema Zod của hợp đồng, gồm cả số bài.
2. React Router tạo mọi trang, cùng `sitemap.xml`, `robots.txt`, `search-index.json` và `build-info.json`. Markdown thành HTML ở bước này. Bài lồng nhau quá sâu không hiển thị được thì chỉ trang đó hiện thông báo, không làm hỏng cả lần tạo.
3. Kiểm tra đủ file cho từng đường dẫn, chuyển script trong HTML ra file, tạo `404.html` không có script.
4. Xong hết mới thay thư mục cũ.

Lúc phát triển (`pnpm dev`) thì không tạo sẵn: mỗi lần mở trang là một lần đọc API, nên đăng bài là thấy ngay.

**Tìm kiếm:** trang `/search` tải `search-index.json` rồi tìm trong trình duyệt, không gọi API. Bỏ dấu cả hai phía trước khi so.

**Lượt xem:** trang bài gửi một lượt cho mỗi bài mỗi ngày, chỉ kèm tên miền của trang giới thiệu. Trình duyệt đang đăng nhập quản trị thì không gửi.

**Link không tồn tại:** chỉ `/admin` và `/admin/*` được chuyển về khung ứng dụng. Trang 404 là một file không chứa script. Các đường dẫn khác không có trang thì phải trả mã 404 thật, để bài nháp hay bài đã xóa không hiện thành trang trống mã 200.

**Giới hạn cần biết:** bài vừa gỡ hoặc xóa vẫn còn trên trang công khai cho tới khi tạo lại xong. Nếu lỡ đăng thông tin nhạy cảm, bạn phải đợi trang quản trị báo đã cập nhật.

## 10. Docker

| Môi trường | Cách chạy |
|---|---|
| Phát triển | Docker Compose chạy MongoDB 8.0 dạng replica set một node. `web` và `api` chạy bằng pnpm |
| Kiểm tra trước khi đăng | Docker Compose chạy MongoDB cùng bản đóng gói của `api` |
| Trên mạng | `api` chạy từ chính image đó, database là Atlas |

Atlas miễn phí hiện dùng MongoDB 8.0 ([nguồn](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/)), nên bản trong Docker chọn giống vậy.

## 11. Chất lượng code

Nguyên tắc, ngưỡng độ phức tạp và cách báo cáo nằm ở [CODE_RULES](CODE_RULES.md). `pnpm lint` chặn vi phạm nặng, `pnpm quality` liệt kê chỗ cần xem lại.

## 12. Mở rộng sau này

| Tính năng | Cần thêm |
|---|---|
| Loại bài mới | Một giá trị `type` và dàn ý của nó |
| Tải PDF lên | Collection và nơi lưu riêng, nguồn thêm trường trỏ tới file |
| Dùng chung nguồn giữa các bài | Tách nguồn thành collection, `key` trong bài giữ nguyên |
| Nhiều người viết | Thêm vai trò. Đây là thay đổi lớn, cần thiết kế lại phần quyền |
