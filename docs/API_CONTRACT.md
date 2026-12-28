# API CONTRACT: Hợp đồng API

- Phiên bản: 1.6, ngày 27/12/2026
- Trạng thái: **đã duyệt** (ADR-038 trong [DECISIONS](DECISIONS.md))
- Yêu cầu: [PRODUCT_SPEC](PRODUCT_SPEC.md). Dữ liệu: [DATABASE_DESIGN](DATABASE_DESIGN.md)

Backend làm theo tài liệu này. Giao diện sau này chỉ dựa vào đây, không cần đọc code backend.

## 1. Một nguồn duy nhất

- Hợp đồng đã được viết thành schema Zod trong `packages/shared/src/contracts/`, mỗi nhóm một file. **Schema là bản chuẩn**, tài liệu này giải thích.
- Kiểu TypeScript sinh ra từ schema. Không nơi nào khai báo lại kiểu của request hay response.
- Backend kiểm tra request bằng schema. Integration test kiểm tra response bằng chính schema đó, nên trả sai hợp đồng thì test hỏng.
- **Đổi hợp đồng** theo thứ tự: bạn duyệt, sửa schema và tài liệu này trong cùng một lần, rồi mới sửa backend và web.

## 2. Quy ước chung

| Mục | Quy ước |
|---|---|
| Địa chỉ gốc | `/api`. Không có số phiên bản, vì chỉ có một web dùng API này và cả hai nằm chung một repo |
| Định dạng | JSON, UTF-8, tên trường kiểu `camelCase` |
| Mã định danh | Chuỗi, tên trường là `id`. Không để lộ `_id` |
| Thời gian | Chuỗi ISO 8601 theo UTC, ví dụ `2026-12-27T02:00:00.000Z` |
| Không có giá trị | Trả `null`, không bỏ trường |
| Trường lạ trong request | Bị từ chối, không lặng lẽ bỏ qua |
| `PATCH` | Chỉ gửi trường cần đổi. Trường không gửi thì giữ nguyên |
| Xác thực | Header `Authorization: Bearer <accessToken>` cho mọi đường dẫn `/api/admin` |
| Kích thước body | Tối đa 1 MB |

**Thành công**

```json
{ "data": { } }
{ "data": [ ], "meta": { "page": 1, "pageSize": 20, "total": 57 } }
```

`200` khi đọc hoặc sửa, `201` khi tạo mới, `202` khi việc còn chạy tiếp, `204` không có body. Danh sách nhận `page` (từ 1) và `pageSize` (mặc định 20, tối đa 100).

**Lỗi**

```json
{ "error": { "code": "VERSION_CONFLICT", "message": "Bài đã được sửa ở nơi khác.", "details": { "currentVersion": 8 } } }
```

- Web xử lý theo `code`. `message` là tiếng Anh, để hiện cho người dùng và có thể đổi câu chữ.
- `details` là `null` khi không có gì thêm.

**Chống ghi đè:** mọi thao tác thay đổi một bài đều gửi `version` đang thấy. Khác với database thì nhận `409 VERSION_CONFLICT`. Mỗi lần thay đổi thành công, `version` tăng 1.

## 3. Mã lỗi

| HTTP | `code` | Khi nào | `details` |
|---|---|---|---|
| 400 | `VALIDATION_FAILED` | Request sai kiểu, thiếu trường, thừa trường | Mảng `{ field, issue }` |
| 401 | `UNAUTHENTICATED` | Thiếu, sai hoặc hết hạn access token; refresh token không dùng được | |
| 401 | `INVALID_CREDENTIALS` | Đăng nhập sai. Không nói sai tên hay sai mật khẩu | |
| 403 | `PASSWORD_INCORRECT` | Nhập sai mật khẩu khi xóa hẳn | `{ attemptsLeft }` |
| 403 | `ORIGIN_NOT_ALLOWED` | API đăng nhập bị gọi từ trang khác | |
| 404 | `NOT_FOUND` | Không có, chưa đăng (với API công khai), hoặc đã quá 48 giờ trong thùng rác | |
| 409 | `VERSION_CONFLICT` | Bài hoặc thiết lập đã được sửa ở nơi khác | `{ currentVersion }` |
| 409 | `ARTICLE_IN_TRASH` | Sửa, đăng, ghim bài đang ở trong thùng rác | |
| 409 | `ARTICLE_NOT_IN_TRASH` | Khôi phục hoặc xóa hẳn bài không ở trong thùng rác | |
| 409 | `ARTICLE_NOT_PUBLISHED` | Ghim bài nháp | |
| 409 | `SLUG_TAKEN` | Slug đã có bài khác dùng, kể cả bài trong thùng rác | |
| 409 | `SLUG_LOCKED` | Đổi slug của bài đã từng đăng | |
| 409 | `TOPIC_NAME_TAKEN` | Trùng tên chủ đề, không phân biệt hoa thường | |
| 409 | `SERIES_NAME_TAKEN` | Trùng tên chuỗi bài, không phân biệt hoa thường | |
| 409 | `TOPIC_LIST_CHANGED` | Sắp thứ tự nhưng danh sách chủ đề đã khác | |
| 409 | `MEDIA_NOT_READY` | Dùng hoặc xác nhận ảnh chưa tải xong, hoặc ảnh đang bị xóa | |
| 413 | `PAYLOAD_TOO_LARGE` | Body quá 1 MB | |
| 422 | `ARTICLE_NOT_PUBLISHABLE` | Đăng, hoặc lưu bài đang đăng, khi chưa đủ điều kiện | Mảng `{ field, issue, line }`, xem mục 5 |
| 429 | `TOO_MANY_ATTEMPTS` | Hết lượt thử mật khẩu, xem mục 6 | `{ retryAfterSeconds }` |
| 429 | `RATE_LIMITED` | Gọi API quá nhanh | `{ retryAfterSeconds }` |
| 500 | `INTERNAL_ERROR` | Lỗi ngoài dự kiến. Chi tiết chỉ nằm trong log | `{ requestId }` |
| 502 | `UPSTREAM_FAILED` | Cloudinary hoặc nơi đăng web không phản hồi | |
| 409 | `SKILL_NAME_TAKEN` | Trùng tên kỹ năng, không phân biệt hoa thường | |
| 409 | `ARTICLE_ALREADY_PUBLISHED` | Đánh dấu sẵn sàng cho bài đang đăng | |
| 409 | `IDEA_LIMIT_REACHED` | Hộp ý tưởng đã đủ 500 ý | |
| 409 | `TERM_TAKEN` | Mục khác của từ điển đã dùng chữ hay cách viết này | |
| 409 | `GLOSSARY_FULL` | Từ điển đã đủ 200 mục | |
| 409 | `SKILL_LIMIT_REACHED` | Vượt 60 kỹ năng, tính cả trong plugin | |
| 422 | `ASSISTANT_KEY_MISPLACED` | Khóa là của dịch vụ AI kia. Khóa chưa được gửi đi đâu | |
| 422 | `ASSISTANT_KEY_REJECTED` | Dịch vụ AI không nhận khóa vừa nhập | |
| 503 | `ASSISTANT_NOT_CONFIGURED` | Hỏi trợ lý khi chưa có khóa | |

- Lỗi `429` luôn kèm header `Retry-After`.
- Sai mật khẩu khi xóa hẳn là `403`, không phải `401`. Nếu trả `401`, web sẽ hiểu nhầm là hết phiên và tự gia hạn rồi gửi lại, làm mất thêm một lượt thử.

## 4. Đường dẫn

### 4.1 Công khai

| Đường dẫn | Trả về |
|---|---|
| `GET /api/health` | `{ status, database }`. `200` khi ổn, `503` khi mất database |
| `GET /api/public/articles` | Danh sách `ArticleSummary`. Lọc bằng `type`, `topic` (slug). Bài ghim trước, rồi theo kiểu sắp xếp mặc định |
| `GET /api/public/articles/:slug` | `PublicArticle` |
| `POST /api/public/articles/:slug/views` | `204`. Gửi `{ referrer }` là tên miền hoặc `null`. Trình duyệt chỉ gửi một lần mỗi ngày cho một bài |
| `GET /api/public/topics` | Mảng `PublicTopic`, theo thứ tự bạn sắp |
| `GET /api/public/site` | `SiteInfo` |
| `GET /api/public/snapshot` | `Snapshot`, dùng lúc tạo trang. Máy chủ có `BUILD_KEY` thì cần header `X-Build-Key`, thiếu hoặc sai nhận `401` |

### 4.2 Đăng nhập

| Đường dẫn | Gửi | Trả về |
|---|---|---|
| `POST /api/auth/login` | `{ username, password }` | `Session` và cookie refresh token |
| `POST /api/auth/email-code` | `{ username, password }` | `204`, mã 6 số nằm trong email. Sai mật khẩu thì trả lời giống hệt lúc đăng nhập sai |
| `POST /api/auth/refresh` | Không có body, dùng cookie | `Session` và cookie mới |
| `POST /api/auth/logout` | Không có body, dùng cookie | `204`, kể cả khi phiên đã hết |

### 4.3 Bài viết

| Đường dẫn | Gửi | Trả về |
|---|---|---|
| `GET /api/admin/articles` | Lọc `status`, `type`, `topicId` | Danh sách `ArticleListItem`, mới sửa trước. Không gồm thùng rác |
| `POST /api/admin/articles` | `{ type, content }`, `content` không bắt buộc | `201`, `AdminArticle`. Dự án không gửi `content` thì có sẵn dàn ý |
| `GET /api/admin/ideas` | | Mảng `Idea`, mới nhất trước |
| `POST /api/admin/ideas` | `{ text }`, 1 đến 2.000 ký tự | `201`, `Idea`. Đủ 500 ý thì nhận `409 IDEA_LIMIT_REACHED` |
| `DELETE /api/admin/ideas/:id` | | `204`. Xóa hẳn, không vào thùng rác |
| `POST /api/admin/ideas/:id/draft` | | `201`, `AdminArticle`. Bài hiện ra và ý biến mất trong cùng một transaction |
| `GET /api/admin/glossary` | | Mảng `GlossaryTerm`: `id`, `term`, `aliases`, `definition`. Xếp theo chữ |
| `POST /api/admin/glossary` | `{ term, aliases, definition }`. Chữ tối đa 60 ký tự, tối đa 8 cách viết khác, giải thích tối đa 300 ký tự | `201`, `GlossaryTerm`. Trùng chữ hay cách viết thì `409 TERM_TAKEN`, đủ 200 mục thì `409 GLOSSARY_FULL` |
| `PUT /api/admin/glossary/:id` | Như trên | `GlossaryTerm` |
| `DELETE /api/admin/glossary/:id` | | `204` |
| `GET /api/admin/articles/:id` | | `AdminArticle` |
| `PATCH /api/admin/articles/:id` | `version` và các trường của `ArticleInput`, thêm `isAutosave: true` khi trình soạn tự lưu. Đổi phần chữ của bài thì bản đang lưu được cất vào lịch sử | `AdminArticle` |
| `GET /api/admin/articles/:id/revisions` | | Mảng `RevisionItem`, mới nhất trước, tối đa 30 |
| `GET /api/admin/articles/:id/revisions/:revisionId` | | `Revision`. Mở lại là việc của trình soạn: đặt nội dung vào rồi lưu như một lần sửa |
| `POST /api/admin/articles/:id/publish` | `{ version }` | `AdminArticle` |
| `POST /api/admin/articles/:id/unpublish` | `{ version }` | `AdminArticle` |
| `POST /api/admin/articles/:id/mark-ready` | `{ version }` | `AdminArticle`. Đánh dấu viết xong, chờ đăng. Bài đang đăng thì nhận `409 ARTICLE_ALREADY_PUBLISHED` |
| `POST /api/admin/articles/:id/unmark-ready` | `{ version }` | `AdminArticle` |
| `POST /api/admin/articles/:id/pin` | `{ version }` | `AdminArticle` |
| `POST /api/admin/articles/:id/unpin` | `{ version }` | `AdminArticle` |
| `POST /api/admin/articles/:id/trash` | `{ version }` | `TrashItem` |

### 4.4 Thùng rác

| Đường dẫn | Gửi | Trả về |
|---|---|---|
| `GET /api/admin/trash` | | Danh sách `TrashItem`, sắp hết hạn trước. `meta` có thêm `serverTime` để web tính thời gian còn lại |
| `POST /api/admin/trash/:id/restore` | `{ version }` | `AdminArticle` ở trạng thái nháp |
| `POST /api/admin/trash/:id/purge` | `{ version, password }` | `204` |

### 4.5 Chủ đề

| Đường dẫn | Gửi | Trả về |
|---|---|---|
| `GET /api/admin/topics` | | Mảng `AdminTopic` |
| `POST /api/admin/topics` | `{ name }` | `201`, `AdminTopic`, nằm cuối danh sách |
| `PATCH /api/admin/topics/:id` | `{ name }` | `AdminTopic`. Slug không đổi |
| `DELETE /api/admin/topics/:id` | | `204`. Bài vẫn còn, chỉ gỡ chủ đề |
| `PUT /api/admin/topics/order` | `{ topicIds }`, đủ mọi chủ đề | Mảng `AdminTopic` theo thứ tự mới |

### 4.5b Chuỗi bài

| Đường dẫn | Gửi | Nhận |
|---|---|---|
| `GET /api/admin/series` | | Mảng `AdminSeries`, mới tạo trước |
| `POST /api/admin/series` | `{ name }` | `201`, `AdminSeries`, chưa có bài nào |
| `PATCH /api/admin/series/:id` | `version`, kèm `name`, `description`, `articleIds` nếu có đổi. `articleIds` là toàn bộ bài theo thứ tự đọc | `AdminSeries`. Slug không đổi. Bài thêm vào mà đang ở chuỗi khác, trong thùng rác hoặc không tồn tại thì nhận `VALIDATION_FAILED` |
| `DELETE /api/admin/series/:id` | | `204`. Bài vẫn còn, chỉ rời chuỗi |

### 4.6 Ảnh

| Đường dẫn | Gửi | Trả về |
|---|---|---|
| `GET /api/admin/media` | | Danh sách `MediaItem`, mới tải trước. Chỉ gồm ảnh đã tải xong |
| `POST /api/admin/media/signature` | `{ contentType, bytes, alt }` | `201`, `UploadTicket` |
| `POST /api/admin/media/:id/confirm` | Không có body | `Media`. Máy chủ hỏi lại Cloudinary, không tin số liệu từ trình duyệt |

Ảnh nhận JPEG, PNG, WebP, GIF, tối đa 10 MB.

### 4.7 Thiết lập và trang công khai

| Đường dẫn | Gửi | Trả về |
|---|---|---|
| `GET /api/admin/settings` | | `Settings` |
| `PATCH /api/admin/settings` | `version` và `{ defaultSort, aboutContent, slogan, intro, nowLearning }`, gửi trường cần đổi | `Settings`. Khác `version` đang lưu thì nhận `409 VERSION_CONFLICT` |
| `GET /api/admin/site-build` | | `SiteBuild` |
| `POST /api/admin/site-build` | Không có body | `202`, `SiteBuild` |

### 4.8 Theo dõi

| Đường dẫn | Gửi | Trả về |
|---|---|---|
| `GET /api/admin/stats` | `days` là `7`, `30` hoặc `90`, mặc định `7` | `Stats` |
| `GET /api/admin/audit-logs` | | Danh sách `AuditLog`, mới nhất trước |
| `GET /api/admin/sessions` | | Mảng `DeviceSession`, mới dùng trước |
| `DELETE /api/admin/sessions/:id` | | `204`. Thiết bị đó không gia hạn được nữa |
| `DELETE /api/admin/sessions` | | `204`. Đăng xuất mọi thiết bị khác, giữ lại thiết bị đang dùng |
| `GET /api/admin/security/summary` | | `SecuritySummary`: địa chỉ của chính bạn theo máy chủ, số chưa đọc, thông báo Critical chưa đọc mới nhất, ba con số 24 giờ qua |
| `GET /api/admin/security/alerts` | `page`, `pageSize` | Trang `SecurityAlert`, mới trước |
| `POST /api/admin/security/alerts/read` | `{ ids }`, 1 đến 100 mã | `204` |
| `POST /api/admin/security/alerts/test` | | `{ email }`: `sent`, `off`, `failed` hoặc `limited`. Tối đa 5 lần mỗi phút |
| `GET /api/admin/account/two-factor` | | `{ enabledAt, recoveryCodesLeft, hasApp, canEmail }` |
| `POST /api/admin/account/two-factor/email-code` | | `204`, gửi mã vào email để xác nhận hoặc để bật |
| `POST /api/admin/account/two-factor/enable-email` | `{ password, code }` | `{ recoveryCodes }`. Bật 2 lớp chỉ bằng email |
| `POST /api/admin/account/two-factor/setup` | | `{ secret, uri }`, chưa lưu gì |
| `POST /api/admin/account/two-factor/enable` | `{ password, secret, code }` | `{ recoveryCodes }`, chỉ trả một lần |
| `POST /api/admin/account/two-factor/recovery-codes` | `{ password, code }` | `{ recoveryCodes }`, mã cũ hết dùng được |
| `POST /api/admin/account/two-factor/disable` | `{ password, code }` | `204` |
| `POST /api/admin/account/password` | `{ currentPassword, newPassword, code? }` | `204`. Thiết bị khác bị đăng xuất |

Đăng nhập nhận thêm `code` tùy chọn. Mã lỗi mới: `TWO_FACTOR_REQUIRED` (401, kèm `{ hasApp, hasEmail }`), `EMAIL_NOT_CONFIGURED` (409), `TWO_FACTOR_INCORRECT` (403, kèm `attemptsLeft`), `TWO_FACTOR_ALREADY_ON` và `TWO_FACTOR_NOT_ON` (409). Nhóm `/api/admin/account` tối đa 30 lần mỗi phút.


### 4.9 Trợ lý viết bài

| Đường dẫn | Gửi | Trả về |
|---|---|---|
| `GET /api/admin/assistant` | | `AssistantStatus` |
| `POST /api/admin/assistant/messages` | `AskAssistantInput` | Luồng `text/event-stream`, mỗi sự kiện là một `AssistantEvent`. Đường duy nhất trình duyệt gọi thẳng API khi đã lên mạng (ADR-050) |
| `POST /api/admin/assistant/rewrite` | `{ task, text }`. `shorten`, `simplify`, `proofread` tối đa 10.000 ký tự. `titles`, `excerpt` tối đa 60.000 ký tự | Luồng sự kiện, chỉ có `text`, `error`, `done`. Không có công cụ nào. 30 lần mỗi phút |
| `GET /api/admin/assistant/settings` | | `AssistantSettings` |
| `PUT /api/admin/assistant/settings/service` | `{ service }`: `gemini` hoặc `claude` | `AssistantSettings` |
| `GET /api/admin/assistant/settings/accounts/:service/models` | | Mảng `AssistantModel` mà khóa đang dùng được |
| `PUT /api/admin/assistant/settings/accounts/:service/key` | `{ apiKey }` | `AssistantSettings`. Khóa được thử với dịch vụ trước khi lưu, lưu xong thì trợ lý dùng dịch vụ đó |
| `DELETE /api/admin/assistant/settings/accounts/:service/key` | | `AssistantSettings` |
| `PUT /api/admin/assistant/settings/accounts/:service/model` | `{ model }` | `AssistantSettings` |
| `POST /api/admin/assistant/settings/skills` | `{ name, description, content }` | `201`, `AssistantSettings` |
| `PATCH /api/admin/assistant/settings/skills/:id` | Trường cần đổi, kể cả `isEnabled` | `AssistantSettings` |
| `DELETE /api/admin/assistant/settings/skills/:id` | | `AssistantSettings` |
| `PUT /api/admin/assistant/settings/plugins` | `{ name, version, description, skills }` | `AssistantSettings`. Đã có plugin cùng tên thì thay |
| `PATCH /api/admin/assistant/settings/plugins/:name` | `{ isEnabled }` | `AssistantSettings` |
| `DELETE /api/admin/assistant/settings/plugins/:name` | | `AssistantSettings` |

- Máy chủ không lưu cuộc trò chuyện. Trình duyệt gửi lại các tin trước, tối đa 60 tin, tin cuối phải của chủ trang.
- Lỗi trước khi mở luồng trả về như mọi API khác. Lỗi sau đó là sự kiện `error`. Sự kiện cuối luôn là `done` hoặc `error`; không có thì coi như mất kết nối.
- Khóa không bao giờ có trong câu trả lời, chỉ có bốn ký tự cuối.
- Đóng kết nối là dừng: máy chủ hủy luôn yêu cầu đang gửi tới dịch vụ AI.

### 4.10 Nội bộ

| Đường dẫn | Gửi | Trả về |
|---|---|---|
| `POST /api/internal/cleanup` | Header `X-Cleanup-Key` | `{ purgedArticles, deletedMedia, buildRequested }` |

## 5. Kiểu dữ liệu

**Giá trị cố định**

| Tên | Giá trị |
|---|---|
| `ArticleType` | `post`, `project`, `note`. Tiêu đề và mô tả của `note` do máy chủ lấy từ nội dung |
| `ArticleStatus` | `draft`, `published` |
| `SortMode` | `newest`, `oldest`, `recently_updated` |
| `ReferenceType` | `web`, `documentation`, `paper`, `pdf`, `publication`, `manual` |
| `SiteBuildState` | `up_to_date`, `updating`, `failed` |

**`ArticleInput`** (mọi trường không bắt buộc, trừ `version`)

| Trường | Kiểu | Giới hạn |
|---|---|---|
| `type` | `ArticleType` | |
| `title` | chuỗi | Tối đa 200 ký tự |
| `slug` | chuỗi | Chữ thường không dấu, số, gạch ngang, tối đa 120 |
| `excerpt` | chuỗi | Tối đa 300 ký tự |
| `content` | chuỗi | Markdown, tối đa 200.000 ký tự |
| `coverMediaId` | chuỗi hoặc `null` | Ảnh đã xác nhận |
| `topicIds` | mảng chuỗi | Tối đa 10, không trùng |
| `references` | mảng `Reference` | Tối đa 100, `key` không trùng |

Nháp lưu được khi còn trống các trường. Gửi `references` hoặc `topicIds` là thay cả danh sách.

**`Reference`:** `key` (chữ thường không dấu, số, gạch ngang, tối đa 40), `type`, `title` (bắt buộc), và `authors`, `url` (chỉ `http`, `https`), `publisher`, `publishedDate` (`YYYY`, `YYYY-MM` hoặc `YYYY-MM-DD`), `accessedDate` (`YYYY-MM-DD`), `note` đều có thể `null`.

**Bài viết**

| Kiểu | Các trường |
|---|---|
| `ArticleSummary` | `slug`, `type`, `title`, `excerpt`, `cover` (`Image` hoặc `null`), `topics` (mảng `{ slug, name }`), `pinned`, `publishedAt`, `contentUpdatedAt`, `readingMinutes` |
| `PublicArticle` | `ArticleSummary` và `content`, `references` |
| `ArticleListItem` | `id`, `type`, `status`, `slug`, `title`, `topics` (mảng `{ id, name }`), `pinned`, `isReady`, `publishedAt`, `updatedAt`, `version` |
| `AdminArticle` | `ArticleListItem` và `excerpt`, `content`, `cover` (`Media` hoặc `null`), `references`, `slugLocked`, `contentUpdatedAt`, `createdAt` |
| `RevisionItem` | `id`, `title`, `savedAt` (lúc bản đó từng được lưu) |
| `Revision` | `RevisionItem` và `excerpt`, `content`, `references` |
| `TrashItem` | `id`, `type`, `title`, `deletedAt`, `purgeAt`, `version` |

**Các kiểu khác**

| Kiểu | Các trường |
|---|---|
| `Image` | `url`, `alt`, `width`, `height` |
| `Media` | `Image` và `id` |
| `MediaItem` | `Media` và `createdAt`, `usedBy` (mảng `{ id, title, isInTrash }`), `isInAbout`, `cleanupAt` (lúc ảnh có thể bị dọn, `null` khi còn được giữ) |
| `Stats` | `daily` (mảng `{ day, views }` đủ mọi ngày, theo giờ Việt Nam), `total`, `previousTotal`, `topArticles` (tối đa 5, `{ id, title, views }`), `referrers` (tối đa 8, `{ host, views }`) |
| `AuditLog` | `id`, `action`, `actor`, `result`, `target` (`{ id, title }` hoặc `null`), `at` |
| `DeviceSession` | `id`, `device`, `startedAt` (hai trường này có thể `null`), `lastUsedAt`, `isCurrent` |
| `UploadTicket` | `mediaId`, `uploadUrl`, `fields` (gửi nguyên cho Cloudinary), `expiresAt` |
| `PublicTopic` | `slug`, `name`, `articleCount` (chỉ bài đã đăng) |
| `AdminTopic` | `id`, `slug`, `name`, `position`, `articleCount` (mọi bài, kể cả nháp và trong thùng rác) |
| `PublicSeries` | `slug`, `name`, `description`, `articles` (mảng slug của các bài đã đăng, theo thứ tự đọc, ít nhất một bài) |
| `AdminSeries` | `id`, `slug`, `name`, `description`, `articles` (mảng `{ id, title, status, inTrash }`), `version` |
| `Session` | `accessToken`, `expiresInSeconds`, `username` |
| `Idea` | `id`, `text`, `createdAt` |
| `Settings` | `defaultSort`, `aboutContent`, `slogan`, `intro`, `nowLearning`, `nowLearningAt` (`null` khi ô trống), `version`, `updatedAt` |
| `SiteInfo` | `name`, `slogan`, `intro`, `nowLearning`, `nowLearningAt`, `aboutContent`, `defaultSort` |
| `Snapshot` | `glossary` (mảng `{ term, aliases, definition }`, thiếu thì coi là trống), `contentVersion`, `generatedAt`, `articleCount`, `site` (`SiteInfo`), `topics` (mảng `PublicTopic`), `series` (mảng `PublicSeries`), `articles` (mảng `PublicArticle` đã sắp đúng thứ tự) |
| `AssistantSettings` | `service`, `accounts` (`gemini` và `claude`, mỗi bên là một `AiAccount`), `plugins` (mảng `WriterPlugin`), `skills` (mảng `WriterSkill`) |
| `AiAccount` | `keySource` (`saved`, `env` hoặc `null`), `keyHint` (bốn ký tự cuối hoặc `null`), `model` |
| `WriterPlugin` | `name`, `version` (có thể `null`), `description`, `installedAt` |
| `AssistantModel` | `id`, `name`, `efforts` (các mức suy nghĩ model nhận, có thể trống) |
| `WriterSkill` | `id`, `name`, `plugin` (tên plugin hoặc `null`), `description`, `content`, `isEnabled`, `updatedAt` |
| `AssistantStatus` | `isReady`, `model` (có thể `null`) |
| `AskAssistantInput` | `messages` (tin của chủ trang, hoặc của trợ lý kèm `draft`), `context` (`page`, `openDraft`), `effort` (`low`, `medium`, `high`, `xhigh`, `max` hoặc `null`) |
| `AssistantEvent` | `text`, `tool` (bước đang làm), `draft` (bản nháp đề xuất), `error` hoặc `done` |
| `SiteBuild` | `state`, `contentVersion`, `publishedVersion` (có thể `null`), `requestedAt` (có thể `null`), `error` (có thể `null`) |

**Lỗi khi chưa đủ điều kiện đăng** (`issue` của `ARTICLE_NOT_PUBLISHABLE`)

| `issue` | `field` | `line` |
|---|---|---|
| `REQUIRED` | `title`, `excerpt`, `content` | `null` |
| `SLUG_INVALID` | `slug` | `null` |
| `CITATION_UNKNOWN` | `content` | Dòng có trích dẫn sai |
| `IMAGE_NOT_ALLOWED` | `content` | Dòng có ảnh từ nơi lạ |

Máy chủ trả **tất cả** lỗi trong một lần, để bạn không phải sửa từng lỗi rồi bấm lại.

## 6. Giới hạn số lần gọi

Tính theo địa chỉ mạng, tách biệt với giới hạn thử mật khẩu ở cuối mục này.

| Nhóm | Mỗi địa chỉ | Mọi địa chỉ cộng lại |
|---|---|---|
| API công khai | 120 lần mỗi phút | |
| Danh sách, chi tiết bài và ghi lượt xem (`/articles`) | 60 lần mỗi phút | 600 lần mỗi phút |
| `/snapshot` | 10 lần mỗi phút | |
| Đăng nhập | 10 lần mỗi phút | xem dưới |
| Gia hạn phiên, đăng xuất | 30 lần mỗi phút | |
| Quản trị | 300 lần mỗi phút | |
| Chữ ký tải ảnh | 30 lần mỗi phút | |
| Trợ lý | 30 lần hỏi mỗi phút, 20 lần gọi mỗi phút cho khóa và model | |
| Dọn thùng rác | 6 lần mỗi giờ | |

Lượt đã bị chặn không tính vào cột cuối, nên một địa chỉ gọi dồn không dùng hết phần của mọi người. Vượt thì nhận `RATE_LIMITED`.

**Thử mật khẩu**, vượt thì nhận `TOO_MANY_ATTEMPTS`:

| Ai | Giới hạn | Khóa bao lâu |
|---|---|---|
| Một địa chỉ lạ | 5 lần sai trong 15 phút | 15 phút. Tái phạm trong 24 giờ: 1 giờ, 6 giờ, rồi 24 giờ |
| Mọi thiết bị lạ cộng lại | 30 lần thử, kể cả lần đúng | 1 giờ. Thiết bị quen vẫn vào được |
| Một thiết bị quen | 5 lần sai trong 15 phút | 15 phút, tái phạm thì 1 giờ |
| Xác nhận xóa hẳn | 5 lần sai trong 15 phút | 15 phút |

Các mức ở bảng đầu, với đăng nhập, gia hạn phiên và đăng xuất, cũng đếm riêng cho thiết bị quen, nên người lạ gọi dồn từ cùng một mạng không chặn được bạn.

Thiết bị quen là trình duyệt có cookie `known_device`, cấp khi đăng nhập đúng hoặc gia hạn phiên, dùng trong 180 ngày. Cookie này không thay được mật khẩu.

## 7. Ngoài phạm vi bản đầu

Không có đường dẫn cho xóa hẳn nhiều bài, đổi mật khẩu trên web, sửa mô tả ảnh sau khi tải lên. Tìm kiếm cũng không có đường dẫn riêng, vì trang công khai tự tìm trong danh sách tạo sẵn. Gọi các đường dẫn chưa có thì nhận `404 NOT_FOUND`.

## 8. Bổ sung ở bản 1.1

Bản 1.0 chưa nói tới các điểm sau. Bạn đã duyệt ngày 27/12/2026.

**Giới hạn độ dài**

| Trường | Tối đa |
|---|---|
| Tên chủ đề | 60 ký tự, bỏ khoảng trắng ở hai đầu, không được trống |
| Nguồn: `title`, `authors` | 500 |
| Nguồn: `publisher` | 200 |
| Nguồn: `note` | 1.000 |
| Mọi link | 2.000 |
| Mô tả ảnh `alt` | 300 |
| `username` | 50 |
| `password` | 128, giữ nguyên khoảng trắng |
| `aboutContent` | 200.000 |
| `slogan` | 120, bỏ khoảng trắng ở hai đầu, được để trống |
| `intro` | 500, bỏ khoảng trắng ở hai đầu, được để trống |

**Quy tắc**

- Trong một nguồn, trường không có giá trị phải gửi `null`, không được bỏ trống. Lý do: gửi `references` là thay cả danh sách, nên thiếu trường dễ là lỗi của web hơn là cố ý.
- Slug không bắt đầu, kết thúc bằng gạch ngang và không có hai gạch ngang liền nhau. Muốn hệ thống tự tạo slug thì không gửi trường `slug`.
- `PATCH /api/admin/settings` phải có ít nhất một trường.
- `status` của health là `ok` hoặc `degraded`, `database` là `up` hoặc `down`.
- API ghi "Không có body" thì không đọc body. Có gửi kèm cũng bị bỏ qua.
- Mã định danh sai dạng trên đường dẫn nhận `404 NOT_FOUND`.
- Mọi response có header `X-Request-Id`, trùng với `requestId` của lỗi 500, để tìm trong log.

**Giá trị `issue` của `VALIDATION_FAILED`**

| `issue` | Nghĩa |
|---|---|
| `REQUIRED` | Thiếu trường |
| `UNKNOWN_FIELD` | Trường không có trong hợp đồng |
| `INVALID_TYPE`, `INVALID_FORMAT`, `INVALID_VALUE` | Sai kiểu, sai dạng, giá trị không được phép |
| `TOO_LONG`, `TOO_SHORT` | Chuỗi hoặc danh sách quá dài, quá ngắn |
| `TOO_LARGE`, `TOO_SMALL` | Số quá lớn, quá nhỏ |
| `INVALID_JSON` | Body không phải JSON |

`field` ghi theo đường dẫn, ví dụ `references.0.title`. Trả tối đa 50 lỗi mỗi lần.

## 9. Làm rõ ở bản 1.2

Các trường hợp bản 1.1 chưa nói tới.

**Bài viết**

- Gỡ bài về nháp thì bỏ ghim, vì nháp không ghim được.
- Bài ghim gần nhất đứng đầu trong nhóm bài ghim.
- Làm lại việc đã làm, ví dụ đăng bài đang đăng, trả `200` và không tăng `version`.
- Phiên bản được kiểm tra trước. Bài vừa bị đổi ở tab khác thì nhận `VERSION_CONFLICT`, kể cả khi nó đã vào hoặc ra khỏi thùng rác.
- `GET /api/admin/articles/:id` với bài trong thùng rác nhận `409 ARTICLE_IN_TRASH`.
- Slug đi theo tiêu đề cho tới khi bạn tự đặt slug khác, hoặc tới lần đăng đầu tiên. Slug tự đặt mà giống hệt slug tự tạo thì vẫn đi theo tiêu đề.
- `topicIds` có chủ đề không tồn tại nhận `400 VALIDATION_FAILED`. `coverMediaId` không tồn tại nhận `409 MEDIA_NOT_READY`.
- Nội dung lồng quá nhiều tầng tới mức không phân tích được nhận `400 VALIDATION_FAILED` khi đăng.

**Phần khác**

- Xóa chủ đề không làm tăng `version` của bài. Trang đang mở vẫn lưu được, trừ khi gửi lại chủ đề đã xóa.
- API công khai chỉ trả chủ đề có ít nhất một bài đang đăng. Tên chủ đề có thể nói trước về bài bạn chưa đăng.
- `aboutContent` không bị kiểm tra ảnh hay trích dẫn. Trang giới thiệu sẽ không hiện ảnh từ nơi lạ.
- Xác nhận ảnh mà file thật quá 10 MB hoặc sai loại nhận `400 VALIDATION_FAILED` với `field` là `file`.
- Chưa cấu hình Cloudinary thì API ảnh trả `502`. Chưa cấu hình khóa dọn thì API dọn luôn trả `401`.
- `publishedVersion` là số đọc được gần nhất, nếu trang công khai tạm thời không trả lời.
