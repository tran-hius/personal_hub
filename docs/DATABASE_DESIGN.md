# DATABASE DESIGN: Thiết kế dữ liệu

- Phiên bản: 1.6, ngày 27/12/2026
- Trạng thái: **đã duyệt ngày 27/12/2026**, gồm cả mục 10 đến 12 (ADR-032 trong [DECISIONS](DECISIONS.md))
- Yêu cầu gốc: [PRODUCT_SPEC](PRODUCT_SPEC.md)

## 1. Các đối tượng

| Đối tượng | Collection | Ghi chú |
|---|---|---|
| Bài viết, dự án | `articles` | Phân biệt bằng trường `type` |
| Nguồn | Nằm trong `articles.references` | Không có collection riêng |
| Chủ đề | `topics` | Bài giữ danh sách `topicIds` |
| Ý tưởng | `ideas` | Tối đa 500 ý, chỉ chủ trang thấy |
| Thuật ngữ | `glossary` | Tối đa 200 mục, dùng chung cho mọi bài |
| Chuỗi bài | `series` | Giữ danh sách `articleIds` theo thứ tự đọc |
| Ảnh | `media` | File nằm trên Cloudinary |
| Thiết lập, trang giới thiệu | `settings` | Chỉ một document |
| Chủ trang | `admins` | Chỉ một document |
| Phiên đăng nhập | `refresh_tokens` | Chỉ giữ bản băm |
| Số lần sai mật khẩu | `auth_attempts` | Tự xóa khi hết hạn |
| Thiết bị quen | `known_devices` | Tối đa 10, chỉ lưu bản băm, tự xóa sau 180 ngày không dùng |
| Nhật ký | `audit_logs` | Chỉ thêm, không sửa |
| Thông báo bảo mật | `security_alerts` | Chỉ có loại, mức và số lần, tự xóa sau 90 ngày |
| Số đếm bảo mật theo giờ | `security_counts` | Tự xóa sau 7 ngày |
| Bản cũ của bài | `article_revisions` | Tối đa 30 bản mỗi bài |
| Lượt xem bài | `article_views` | Mỗi bài mỗi ngày một document |
| Lượt xem theo trang giới thiệu | `referrer_views` | Mỗi tên miền mỗi ngày một document |

Video không có đối tượng riêng, vì chỉ là một dòng link trong nội dung bài. Thùng rác cũng không phải collection riêng, chỉ là trạng thái của bài.

## 2. ERD

```mermaid
erDiagram
    ADMIN ||--o{ REFRESH_TOKEN : "có phiên"
    ARTICLE ||--o{ ARTICLE_REVISION : "có bản cũ"
    ARTICLE ||--o{ ARTICLE_VIEW : "có lượt xem"
    ARTICLE }o--o{ TOPIC : "gắn chủ đề"
    SERIES |o--o{ ARTICLE : "xếp thứ tự"
    ARTICLE ||--o{ REFERENCE : "chứa sẵn"
    ARTICLE }o--o{ MEDIA : "dùng ảnh"
    SETTINGS |o--o| MEDIA : "ảnh giới thiệu"
    ARTICLE ||..o{ AUDIT_LOG : "được ghi lại"

    ARTICLE {
        ObjectId _id PK
        string type "post hoặc project"
        string slug UK
        string title
        string excerpt
        string content "Markdown gốc"
        ObjectId coverMediaId FK
        ObjectId[] topicIds FK
        ObjectId[] mediaIds FK "mọi ảnh bài có nhắc tới"
        string status "draft hoặc published"
        date pinnedAt
        date publishedAt
        date deletedAt
        date purgeAt
        int version
        date createdAt
        date contentUpdatedAt "ngày cập nhật hiển thị"
        date updatedAt
    }
    SERIES {
        ObjectId _id PK
        string name UK
        string slug UK
        string description
        ObjectId[] articleIds FK "theo thứ tự đọc"
        int version
        date createdAt
        date updatedAt
    }
    REFERENCE {
        string key "duy nhất trong bài"
        string type
        string title
        string authors
        string url
        string publisher
        string publishedDate
        string accessedDate
        string note
    }
    TOPIC {
        ObjectId _id PK
        string name UK
        string slug UK
        int position
        date createdAt
        date updatedAt
    }
    MEDIA {
        ObjectId _id PK
        string publicId UK
        string url
        string alt
        int width
        int height
        string state "pending, active hoặc deleting"
        date lastLinkedAt
        date createdAt
    }
    SETTINGS {
        string _id PK "luôn là site"
        string defaultSort
        string aboutContent
        string slogan
        string intro
        ObjectId[] aboutMediaIds FK
        int version
        int contentVersion
        date buildRequestedAt
        string buildError
        date updatedAt
    }
    ADMIN {
        string _id PK "luôn là owner"
        string username
        string passwordHash
        int loginCount
        date createdAt
        date updatedAt
    }
    REFRESH_TOKEN {
        ObjectId _id PK
        string tokenHash UK
        string familyId
        string device
        date startedAt
        date expiresAt
        date usedAt
        int useCount
        date revokedAt
    }
    AUTH_ATTEMPT {
        string _id PK "loại và đối tượng"
        int failures
        date expiresAt
        boolean allowed
    }
    ARTICLE_REVISION {
        ObjectId _id PK
        ObjectId articleId FK
        string title
        string excerpt
        string content
        object[] references
        ObjectId[] mediaIds FK
        date savedAt
        date createdAt
    }
    ARTICLE_VIEW {
        ObjectId articleId FK
        date day
        int views
    }
    REFERRER_VIEW {
        string host
        date day
        int views
    }
    AUDIT_LOG {
        ObjectId _id PK
        string action
        string actor "owner, system hoặc unknown"
        string targetId
        string targetTitle
        string result
        date at
    }
```

`FK` ở đây là liên kết do backend giữ. MongoDB không tự kiểm tra khóa ngoại.

## 3. Lý do của các lựa chọn

| Lựa chọn | Lý do | Đánh đổi |
|---|---|---|
| Nguồn nằm trong bài | Bạn đã chọn mỗi bài có danh sách riêng. Đọc bài chỉ cần một truy vấn, xóa bài là nguồn đi theo | Dùng lại nguồn ở bài khác phải nhập lại |
| Bài giữ `topicIds` | Số chủ đề mỗi bài nhỏ, không cần collection trung gian | Xóa chủ đề phải cập nhật nhiều bài trong một transaction |
| Dự án dùng chung collection với bài | Cùng trường, cùng luồng đăng và xóa | Thêm loại có trường rất khác thì cần xem lại |
| Thùng rác dùng `deletedAt`, `purgeAt`, tách khỏi `status` | Không lẫn "đang nháp" với "đã xóa" | Mọi truy vấn phải lọc `deletedAt`, nên việc lọc chỉ nằm trong repository |
| `admins` và `settings` dùng `_id` cố định | Database tự bảo đảm chỉ có một bản ghi | Không có |
| `version` trong bài | Phát hiện hai cửa sổ cùng sửa | Web phải gửi kèm `version` khi lưu |
| Bài giữ `mediaIds` | Biết chính xác ảnh nào còn được dùng ở đâu, để không xóa nhầm ảnh dùng chung | Phải tách danh sách ảnh từ nội dung mỗi lần lưu |
| `contentUpdatedAt` tách khỏi `updatedAt` | Gỡ chủ đề hay ghim bài không làm sai ngày cập nhật mà người đọc thấy | Thêm một trường |

## 4. Ràng buộc và index

| Collection | Index | Mục đích |
|---|---|---|
| `articles` | `slug` duy nhất | Mở bài theo link, giữ chỗ slug khi bài trong thùng rác |
| `articles` | `status, deletedAt, type, publishedAt` | Danh sách công khai |
| `articles` | `topicIds` | Trang chủ đề, đếm số bài |
| `articles` | `purgeAt`, chỉ cho document có `purgeAt` | Tìm bài quá hạn. **Không phải TTL**, lý do ở mục 6 |
| `topics` | `name` duy nhất, không phân biệt hoa thường; `slug` duy nhất | Tránh trùng chủ đề |
| `series` | `name` duy nhất, không phân biệt hoa thường; `slug` duy nhất | Tránh trùng chuỗi |
| `articles` | `mediaIds` | Kiểm tra ảnh còn được dùng không |
| `media` | `publicId` duy nhất; `state, createdAt` | Dọn ảnh |
| `refresh_tokens` | `tokenHash` duy nhất; `familyId`; TTL trên `expiresAt` | Tra token, hủy chuỗi phiên, tự dọn |
| `auth_attempts` | TTL trên `expiresAt` | Tự dọn |
| `known_devices` | `tokenHash` duy nhất; TTL trên `expiresAt` | Nhận ra thiết bị, tự dọn |
| `audit_logs` | TTL trên `at`, 365 ngày | Tự xóa nhật ký sau một năm (OQ-06) |
| `security_alerts` | TTL trên `firstAt`, 90 ngày; `kind, firstAt` | Xếp mới trước, tự dọn, tìm thông báo cùng loại để gộp |
| `security_counts` | `hour` duy nhất, kèm TTL 7 ngày | Cộng dồn theo giờ, tự dọn |
| `article_revisions` | `articleId, createdAt`; `mediaIds` | Mở lịch sử, biết ảnh nào còn nằm trong bản cũ |
| `article_views` | `articleId, day` duy nhất; `day` | Cộng dồn, thống kê theo khoảng ngày |
| `referrer_views` | `host, day` duy nhất; TTL trên `day`, 365 ngày | Cộng dồn, tự dọn |

Bài không ở trong thùng rác thì **không có trường** `deletedAt` và `purgeAt`, không lưu `null`. Khôi phục là gỡ hẳn hai trường này. Nhờ vậy index `purgeAt` chỉ chứa bài trong thùng rác.

Index được khai báo ở `apps/api/src/repositories/indexes.ts` và tạo khi máy chủ khởi động. Đổi tùy chọn của một index đã có thì MongoDB báo lỗi và máy chủ không khởi động, nên phải xóa index cũ bằng tay trước.

Kiểm tra ở backend: độ dài từng trường, `references.key` duy nhất trong bài và chỉ gồm chữ thường không dấu, số, gạch ngang. Chủ đề phải tồn tại khi lưu bài.

## 5. Slug

- Bài mới chưa có tiêu đề dùng slug tạm theo mã bài, nên nhiều bản nháp trống không trùng nhau.
- Tạo từ tiêu đề: bỏ dấu tiếng Việt, đổi `đ` thành `d`, nối bằng gạch ngang.
- Trùng thì thêm số ở cuối. Index duy nhất là lớp chặn cuối cùng khi hai yêu cầu đến cùng lúc.
- Tiêu đề không cho ra slug dùng được, ví dụ chỉ có biểu tượng, thì phải tự nhập slug trước khi đăng.
- Khóa lại khi `publishedAt` có giá trị lần đầu.
- Đổi tên chủ đề không đổi slug của chủ đề, để link đã chia sẻ còn dùng được.

## 6. Vòng đời xóa

```mermaid
stateDiagram-v2
    [*] --> Nhap : tạo bài
    Nhap --> DaDang : đăng
    DaDang --> Nhap : gỡ
    Nhap --> ThungRac : xóa
    DaDang --> ThungRac : xóa
    ThungRac --> Nhap : khôi phục trong 48 giờ
    ThungRac --> [*] : xóa hẳn bằng mật khẩu
    ThungRac --> [*] : quá 48 giờ
```

**Vào thùng rác:** `deletedAt` là giờ máy chủ, `purgeAt` bằng `deletedAt` cộng 48 giờ, `pinnedAt` bị xóa. Mọi thời điểm lưu theo UTC.

**Khôi phục:** chỉ thành công khi `purgeAt` còn lớn hơn giờ hiện tại. Điều kiện này được kiểm tra trong cùng transaction với lệnh cập nhật.

**Xóa hẳn bằng tay:** bài phải đang có `deletedAt` và đúng `version` mà bạn nhìn thấy khi mở hộp xác nhận. Máy chủ đọc lại bài trong transaction sau khi mật khẩu đúng, không khớp thì hủy cả transaction. Nhờ vậy bài vừa được khôi phục ở tab khác không bị xóa. Ngược lại, mọi lệnh sửa, đăng, ghim đều đòi bài không có `deletedAt`.

**Dọn tự động:** chỉ xóa document có `purgeAt` nhỏ hơn hoặc bằng giờ hiện tại. Hai điều kiện loại trừ nhau, nên khôi phục và dọn chạy cùng lúc cũng không xóa nhầm. Bài đang dùng không có `purgeAt` nên không bao giờ khớp.

**Vì sao không dùng TTL của MongoDB cho bài viết:** TTL tự xóa document nhưng không ghi được nhật ký, không xóa được ảnh trên Cloudinary, và không hứa xóa đúng giờ ([nguồn](https://www.mongodb.com/docs/manual/core/index-ttl/)). TTL chỉ dùng cho token, số lần sai mật khẩu và nhật ký.

## 7. Transaction

| Thao tác | Cùng một transaction |
|---|---|
| Xóa chủ đề | Gỡ khỏi mọi bài, xóa chủ đề, tăng `contentVersion`, ghi nhật ký. Không đổi `version` của bài |
| Lưu bài | Cập nhật bài, `mediaIds` và `lastLinkedAt` của từng ảnh. Từ chối ảnh đang `deleting`. Bài đang đăng thì tăng `contentVersion` |
| Xóa hẳn bài | Xóa bài, chuyển sang `deleting` những ảnh không còn bài nào (kể cả trong thùng rác) hay trang giới thiệu dùng, ghi nhật ký |
| Đăng, gỡ, đưa vào thùng rác, khôi phục | Cập nhật bài, tăng `contentVersion`, ghi nhật ký |
| Ghim, đổi tên và sắp thứ tự chủ đề, đổi thiết lập | Thực hiện thay đổi, tăng `contentVersion` |
| Tạo tài khoản | Tạo tài khoản, ghi nhật ký |
| Đăng nhập | Xác nhận mật khẩu vừa kiểm tra vẫn là mật khẩu hiện tại, tạo phiên |
| Gia hạn | Đánh dấu token cũ đã dùng, tạo token mới |
| Đặt lại mật khẩu | Đổi mật khẩu, hủy mọi phiên, ghi nhật ký |

- Lưu bài có ghi vào `media`, nên nếu cùng lúc có lệnh xóa hẳn đang đánh dấu chính ảnh đó, MongoDB báo xung đột và một bên phải chạy lại. Ảnh không thể vừa được gắn vào bài vừa bị xóa.
- Ảnh có bản ghi `pending` ngay khi cấp chữ ký. Quá 24 giờ mà chưa tải xong, hoặc `active` mà không bài nào dùng quá 7 ngày kể từ lúc bị gỡ, thì được dọn.
- Cloudinary nằm ngoài transaction. Ảnh được đánh dấu `deleting` trước, xóa trên Cloudinary sau, lỗi thì lần dọn sau thử lại.
- MongoDB chỉ hỗ trợ transaction khi chạy dạng replica set. Vì vậy MongoDB trong Docker phải là replica set một node. Atlas miễn phí có sẵn ba node ([nguồn](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/)).

## 8. Sao lưu

Atlas có sao lưu cho cụm miễn phí, nhưng là dịch vụ trả phí (0,10 USD mỗi ngày, tối đa 3 USD mỗi tháng) và đang thử nghiệm, có thể chưa mở cho tài khoản của bạn ([nguồn](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup.md)). Bạn đã chọn cách miễn phí: **một lệnh chạy trên máy bạn, lưu bản sao lưu vào ổ D**, ngoài thư mục mã nguồn.

Lưu ý:

- Lệnh không tự chạy. Quên chạy thì mất những gì thay đổi từ lần sao lưu trước.
- Ổ D hỏng thì mất luôn bản sao lưu. Thỉnh thoảng nên chép thêm một bản ra nơi khác.
- Bài đã xóa hẳn vẫn còn trong các bản sao lưu cũ cho tới khi bản đó bị xóa.
- Sau khi khôi phục từ bản sao lưu, bài nào đã bị gỡ, bỏ thùng rác hay xóa hẳn sau thời điểm sao lưu thì về nháp, không tự đăng lại. Biết được nhờ database hiện tại và nhật ký. Nhật ký chỉ giữ một năm, nên bài xóa hẳn từ hơn một năm trước thì không còn dấu.
- Ảnh không nằm trong bản sao lưu database.

**Lệnh `pnpm db:backup` và `pnpm db:restore`** (cách dùng ở [OPERATIONS](OPERATIONS.md) mục 9):

- Đọc mọi collection tại đúng một thời điểm, ghi ra một file nén có dòng tổng ở cuối. File thiếu dòng hoặc bị cắt thì không dùng để khôi phục được.
- Không sao lưu `admins`, `refresh_tokens`, `auth_attempts`, `known_devices`, `security_alerts`, `security_counts`, để file sao lưu không chứa gì dùng để đăng nhập.
- Khôi phục ghi vào các collection tạm rồi mới đổi tên vào chỗ thật. Đứt mạng giữa chừng thì dữ liệu cũ còn nguyên. Nhật ký và ý tưởng chỉ được thêm vào, không bị thay, vì file sao lưu cũ không có ý tưởng nào.
- `contentVersion` sau khi khôi phục lớn hơn mọi số từng dùng, để trang công khai được tạo lại.

## 9. Ước tính dung lượng

Một bài dài 5.000 từ tiếng Việt chiếm khoảng 30 đến 40 KB. Ước tính 1.000 bài như vậy khoảng 40 MB, còn xa mức 512 MB của Atlas miễn phí. Ảnh không tính vào đây.

## 10. Thay đổi ở bản 1.2

Phát sinh khi làm và review M2. Không thay đổi quy tắc nào bạn đã chốt.

| Collection | Thay đổi | Lý do |
|---|---|---|
| `admins` | Thêm `loginCount`, tăng mỗi lần đăng nhập đúng | Đăng nhập đúng lúc đặt lại mật khẩu thì MongoDB thấy hai bên cùng ghi một chỗ và bắt một bên chạy lại. Thiếu nó, người biết mật khẩu cũ có thể giữ được phiên sau khi bạn đổi mật khẩu |
| `refresh_tokens` | Bỏ `replacedBy`, thêm `useCount` | Không nơi nào cần biết token nào thay token nào. `useCount` để gia hạn và đăng xuất cùng lúc cũng bị coi là xung đột như trên |
| `refresh_tokens` | Bỏ `adminId` | Hệ thống chỉ có một tài khoản |
| `auth_attempts` | Bỏ `blockedUntil`, thêm `allowed` | Lúc hết bị chặn luôn trùng với `expiresAt`. `allowed` cho biết lần gọi vừa rồi có được phép không, đọc ngay từ thao tác nguyên tử |
| `audit_logs` | `actor` có thêm `unknown` | Người nhập sai mật khẩu chưa chắc là chủ trang |

## 11. Chi tiết ở bản 1.3 và 1.4

Phát sinh khi làm M3. Không thêm collection nào.

| Chỗ | Chi tiết | Lý do |
|---|---|---|
| `articles.references` | Ngày truy cập là chuỗi `accessedDate` thay cho kiểu ngày `accessedAt` | Khớp với hợp đồng API đã duyệt |
| `articles.mediaIds` | Gồm mọi ảnh mà nội dung, nguồn hay ảnh bìa **có nhắc tới mã của nó**, kể cả ảnh chỉ nằm trong link | Xóa ảnh là không lấy lại được. Thà giữ thừa một ảnh còn hơn xóa nhầm |
| `media.lastLinkedAt` | Cũng được cập nhật khi ảnh bị gỡ khỏi bài | Để 7 ngày tính từ lúc gỡ, không phải từ lúc gắn |
| `settings` | Được tạo tự động khi máy chủ khởi động lần đầu | Mọi chỗ khác luôn có thiết lập để đọc |
| `settings.version` | Tăng mỗi lần lưu thiết lập. Bản tạo trước khi có trường này được bổ sung lúc khởi động | Hai tab cùng sửa trang giới thiệu thì lần sau bị báo xung đột (OQ-13) |
| Tạo chủ đề mới | Không tăng `contentVersion` | Chủ đề chưa có bài đăng thì người đọc không thấy |

## 12. Bổ sung ở bản 1.5

Cho các chức năng bạn chọn từ dự án the-margin.

| Chỗ | Chi tiết | Lý do |
|---|---|---|
| `article_revisions` | Cất bản sắp bị thay ở mọi lần lưu, trong cùng transaction. Quá 30 bản thì bỏ những bản nằm sát nhau nhất, trừ 10 bản mới nhất | Không lần lưu nào làm mất bản trước nó. Lưu liên tục cũng không đẩy mất bản cũ |
| `article_revisions.mediaIds` | Ảnh còn nằm trong bản cũ thì không bị dọn | Mở lại bản cũ vẫn đủ ảnh. Đổi lại, ảnh đã gỡ khỏi bài có thể nằm trên Cloudinary lâu hơn 7 ngày |
| `article_views`, `referrer_views` | `day` là 0 giờ của ngày theo giờ Việt Nam. Không có địa chỉ mạng, cookie hay mã người đọc | Đủ để vẽ biểu đồ mà không giữ dữ liệu cá nhân |
| `referrer_views` | Tối đa 200 tên miền mỗi ngày, và mỗi mạng chỉ thêm được 10 tên mới | Tên miền do trình duyệt gửi, người lạ có thể bịa ra vô số tên |
| `refresh_tokens.device` | Tên ngắn như "Chrome trên Windows", không lưu nguyên chuỗi trình duyệt gửi tới. Phiên cũ không có trường này | Đủ để nhận ra thiết bị |
| Access token | Có thêm mã phiên | Để biết phiên nào là phiên đang dùng |
| Xóa hẳn bài | Xóa luôn lịch sử và lượt xem của bài | Xóa hẳn nghĩa là không còn gì |

## 13. Bổ sung ở bản 1.6

| Chỗ | Chi tiết | Lý do |
|---|---|---|
| `series.articleIds` | Một bài chỉ thuộc một chuỗi. Mọi thay đổi của chuỗi đều tăng `contentVersion` trong cùng transaction, nên hai lần sửa cùng lúc phải lần lượt | "Bài trước" và "bài sau" luôn rõ ràng |
| Bài trong thùng rác | Vẫn giữ chỗ trong chuỗi, người đọc không thấy. Xóa hẳn thì mới rời chuỗi | Khôi phục bài thì bài về đúng chỗ cũ |
| Chuỗi chưa có bài đăng | Không có trong bản công khai | Tên chuỗi có thể nói trước về bài chưa đăng |

## 13. Bổ sung ở bản 1.6

| Nơi | Thay đổi | Lý do |
|---|---|---|
| `assistant_config` | Collection mới, đúng một document `_id: writer`: `service`, `accounts` (`gemini` và `claude`, mỗi bên có `sealedKey`, `keyHint`, `model`), `plugins` (mảng), `skills` (mảng, tối đa 60, kể cả trong plugin) | Chỉ có một trợ lý và vài kỹ năng, nên không cần nhiều collection. Không cần index |
| `assistant_config`, bản đầu | `sealedKey`, `keyHint`, `model` nằm ở tầng ngoài, chỉ dành cho Gemini | Vẫn đọc được. Thay hoặc xóa khóa Gemini thì hai trường khóa cũ bị xóa hẳn |
| `skills.plugin` | Tên plugin mang kỹ năng tới, hoặc `null`. Thay plugin là một lần ghi duy nhất | Không có lúc nào plugin chỉ còn một nửa |
| `accounts.*.sealedKey` | Khóa của dịch vụ AI, mã hóa AES-256-GCM bằng khóa sinh từ `ACCESS_TOKEN_SECRET` | Chỉ có bản sao database thì không đọc được khóa |
| Sao lưu | Không gồm `assistant_config` | File sao lưu không chứa khóa, kể cả khóa đã mã hóa |

## 14. Thay đổi ngày 28/12/2026

Theo [SECURITY_PLAN](SECURITY_PLAN.md) và ADR-054.

| Collection | Thay đổi | Lý do |
|---|---|---|
| `auth_attempts` | Thêm `resetAt`, `strikes`. `expiresAt` nay chỉ là lúc được xóa | Phải nhớ các lần bị khóa trước thêm 24 giờ để khóa lâu dần, nên lúc hết khóa và lúc xóa không còn trùng nhau |
| `known_devices` | Mới: `tokenHash`, `lastUsedAt`, `expiresAt` | Nhận ra trình duyệt từng đăng nhập đúng |
| `admins` | Thêm `twoFactor`: `null` hoặc `{ sealedSecret, recoveryHashes, lastStep, enabledAt }` | Đăng nhập 2 lớp (ADR-057). Khóa đã mã hóa, mã dự phòng chỉ có bản băm. Thiếu trường này là đang tắt |
| `admins` | `twoFactor.sealedSecret` có thể là `null`: 2 lớp chỉ dùng email. Thêm `emailCodes`: `{ known, strangers }`, mỗi chỗ một mã `{ hash, expiresAt }` | Mã đăng nhập qua email (ADR-058). Máy lạ có chỗ riêng nên không làm hỏng mã của chủ trang |
| `ideas` | Mới: `text`, `createdAt` | Hộp ý tưởng (ADR-059) |
| `glossary` | Mới: `term`, `aliases`, `definition`, `createdAt`, `updatedAt`. Không có index riêng: mỗi lần ghi đều tăng `contentVersion` trong cùng transaction, nên hai lần thêm cùng lúc phải chạy lần lượt và không lọt qua bước kiểm tra trùng | Từ điển thuật ngữ (ADR-061) |
| `articles` | `type` có thêm giá trị `note`. Thêm `isAutosaved`, `isReady`, thiếu thì coi là `false` | Ghi chú ngắn, lịch sử không đầy những bản tự lưu cách nhau vài giây, và cột Ready to publish của trang Board |
| `settings` | Thêm `nowLearning`, `nowLearningAt` | Mục "Now learning" ở trang chủ. Tự bổ sung cho thiết lập cũ lúc khởi động |
| `security_alerts` | Mới: `kind`, `severity`, `count`, `firstAt`, `lastAt`, `readAt` | Thông báo bất thường (ADR-056) |
| `security_counts` | Mới: `hour`, `failedLogins`, `blockedCalls`, `serverErrors` | Con số 24 giờ qua, còn nguyên khi API ngủ dậy |

Document cũ thiếu `resetAt` thì được đếm lại từ đầu, không cần chuyển đổi.
