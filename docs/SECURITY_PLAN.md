# SECURITY PLAN: Rate limiting, giám sát và Cloudflare

- Phiên bản: 1.2, ngày 29/12/2026
- Trạng thái: đợt 1 đã chạy trên web. Đo từ hai mạng cho thấy gọi qua `hieutrann.id.vn/api` thì mọi người bị đếm chung, cách sửa ở ADR-055 đang chờ tên miền `api`. Đợt 2 đã viết code. Đợt 3 chưa bắt đầu.
- Đợt 2 khác với bản 1.1: chuông là mục Security ở thanh bên, bấm vào mở trang. Đánh dấu đã đọc chỉ nhận mã của thông báo đang hiện, không có nút đọc hết, để thông báo vừa tới không bị bỏ qua. Mỗi lần đăng nhập từ máy mới là một thông báo và một email riêng. Email giới hạn theo từng loại (3 mỗi ngày, máy mới 10), để kẻ dò mật khẩu không làm mất email của việc khác. Bảng ngưỡng nằm ở `entities/security-alert.ts`.
- Khác với bản 1.0: đọc danh sách và chi tiết bài dùng chung mức với ghi lượt xem (60 mỗi địa chỉ, 600 chung). `/snapshot` không có trần chung, vì người không có khóa mà làm đầy được trần thì không tạo lại trang được nữa. `BUILD_KEY` dài từ 43 ký tự như các khóa khác. Đăng xuất một thiết bị bất kỳ thì quên mọi thiết bị quen, thiết bị còn đăng nhập tự nhận mã mới.
- Liên quan: [ARCHITECTURE](ARCHITECTURE.md) mục 7, [API_CONTRACT](API_CONTRACT.md) mục 6, [OPERATIONS](OPERATIONS.md) mục 6

**Cách đọc:** mục 1 đến 6 dành cho bạn. Mục 7 là phần kỹ thuật để người viết code làm theo. Mục 10 là các điều cần bạn chốt.

## 1. Tóm tắt

Ba đợt, làm theo thứ tự. Mỗi đợt tự dùng được, dừng ở đợt nào cũng không hỏng gì.

| Đợt | Bạn được gì | Ai làm |
|---|---|---|
| **1. Rate limiting** | Vá lỗ đang hở: người lạ không còn thử mật khẩu quá giới hạn, và không khóa được bạn ra ngoài | Mình viết code, bạn thêm 2 biến trên Render |
| **2. Giám sát** | Có bất thường thì web báo ngay trong trang quản trị, việc nặng thì gửi thêm email | Mình viết code, bạn tạo 2 tài khoản miễn phí |
| **3. Cloudflare** | Lớp chắn bên ngoài do bạn tự điều khiển, và đỡ tốn băng thông Render | Bạn bấm trên Cloudflare và PA Vietnam, mình chỉ từng bước |

**Chi phí:** 0 đồng với các gói miễn phí. Có thể phát sinh 0,25 USD mỗi tháng nếu Render tính địa chỉ `api` là tên miền thứ ba (mục 10, câu 3).

**Không thêm thư viện nào.**

## 2. Tình trạng hiện nay

Thử ngày 28/12/2026. Tấn công thử trên bản chạy riêng, còn web thật chỉ gọi vài chục lần để đo.

| Điểm | Kết quả | Đánh giá |
|---|---|---|
| Chèn lệnh vào đăng nhập, địa chỉ trang | Gần 20 mẫu đều bị từ chối | Ổn |
| Một địa chỉ gọi dồn 5.000 lần (bản chạy riêng) | 120 lần được trả lời, phần còn lại bị chặn | Ổn |
| Một người gọi 20 lần vào mục chỉ cho 6 lần mỗi giờ (web thật) | **12 lần lọt** | **Hở** |
| Băng thông Render | Gói miễn phí chỉ có **5 GB mỗi tháng**, chung cho mọi web trong tài khoản | **Dễ bị đánh cạn** |
| Có người dò mật khẩu | Chỉ ghi vào nhật ký, không báo | Thiếu |

### 2.1 Vì sao giới hạn bị hở

Trước API có vài máy trung gian. API đang lấy địa chỉ của máy trung gian cuối cùng, mà máy này thay đổi giữa các lần gọi. Hậu quả theo cả hai chiều:

- Một kẻ dò mật khẩu bị đếm thành nhiều người, nên thử được nhiều hơn 5 lần.
- Nhiều người bị đếm chung thành một, nên người lạ nhập sai có thể làm bạn bị khóa 15 phút.

### 2.2 Vì sao 5 GB là điểm yếu

Lần đầu mở trang chủ tải khoảng 267 KB (đo trên bản build ở máy mình, đã nén). Như vậy chỉ cần **khoảng 19.000 lượt mở** là hết 5 GB, một script chạy liên tục làm được việc này. Hết băng thông thì:

- Tài khoản Render không gắn thẻ: các dịch vụ miễn phí bị ngưng tới hết tháng.
- Có gắn thẻ: bị tính 0,15 USD cho mỗi GB vượt.

Hiện chưa có gì đáng lo: từ lúc lên mạng tới 16 giờ ngày 28/12, hai dịch vụ của web này mới dùng khoảng 67 MB. Các web khác trong tài khoản chưa tính vào.

Khi Cloudflare giữ sẵn file tĩnh (đợt 3), mỗi lượt mở chỉ còn lấy khoảng 50 KB từ Render, tức là chịu được nhiều hơn khoảng 5 lần. Đây là lý do lớn nhất để có Cloudflare riêng.

## 3. Bức tranh sau khi xong

```text
Người truy cập
   │
   ▼
[Cloudflare của bạn]     chặn trang dò quét, giới hạn 10 giây, giữ sẵn file tĩnh
   │
   ▼
[Render]                 lọc DDoS lớn, có sẵn
   │
   ▼
[API]                    nhận đúng địa chỉ → giới hạn từng người → trần chung → kiểm tra dữ liệu
   │
   ├── [Bộ giám sát] ──► chuông trong trang quản trị ──► email khi việc nặng
   ▼
[MongoDB]

[UptimeRobot] đứng ngoài, 5 phút xem web còn sống không
```

Mỗi lớp lo một việc. Cloudflare có bị vượt qua thì API vẫn tự giới hạn được.

## 4. Đợt 1: Rate limiting

### 4.1 Nhận đúng địa chỉ người truy cập

Máy chủ Cloudflare đứng trước Render ghi địa chỉ thật vào header `CF-Connecting-IP`. Người gọi tự ghi header này để giả mạo thì bị Cloudflare từ chối. API sẽ đọc header đó thay cho việc đếm số lớp trung gian.

**Không cần bật log chi tiết nữa.** Trước đây mình xin bạn bật để đo, nhưng cách mới không cần, nên địa chỉ của người đọc không phải ghi ra log.

Có một điều tài liệu của Render không nói rõ: gọi qua `hieutrann.id.vn/api` thì yêu cầu đi qua Render hai lần, chưa chắc header còn giữ địa chỉ của bạn. Cách kiểm tra sau khi đưa lên:

1. Trang quản trị hiện dòng **Your address as the server sees it**. Bạn so với địa chỉ ở trang kiểm tra IP bất kỳ.
2. Mình gọi lại mục giới hạn 6 lần: lần thứ 7 phải bị chặn, không lần nào lọt.
3. Bạn mở bằng 4G trên điện thoại: vẫn vào được, vì là một địa chỉ khác.

Nếu header không giữ được địa chỉ thật, trang quản trị sẽ gọi thẳng `api.hieutrann.id.vn` ở đợt 3. Trong lúc chờ, lớp 4.2 vẫn chặn được việc dò mật khẩu.

### 4.2 Chống dò mật khẩu

Theo cách OWASP gọi là *device cookies*: phân biệt **thiết bị quen** (từng đăng nhập đúng) với **thiết bị lạ**.

| Lớp | Áp dụng cho | Giới hạn | Vượt thì |
|---|---|---|---|
| A | Từng địa chỉ lạ | 5 lần sai trong 15 phút | Khóa 15 phút. Tái phạm trong 24 giờ: 1 giờ, 6 giờ, rồi 24 giờ |
| B | **Mọi thiết bị lạ cộng lại** | 30 lần thử mỗi giờ | Thiết bị lạ phải đợi hết giờ đó. Thiết bị quen vẫn vào bình thường |
| C | Từng thiết bị quen | 5 lần sai trong 15 phút | Khóa riêng thiết bị đó 15 phút, lâu nhất 1 giờ |

**Lớp B là điểm mới quan trọng nhất.** Kẻ xấu có 1.000 địa chỉ thì cả đám vẫn chỉ được 30 lần mỗi giờ, khoảng 263.000 lần một năm. Mật khẩu ngẫu nhiên từ 12 ký tự trở lên thì con số đó không đáng kể.

**Thiết bị quen hoạt động ra sao:** đăng nhập đúng xong, trình duyệt giữ một mã ngẫu nhiên trong 180 ngày. Mã này **không thay được mật khẩu**, chỉ cho bạn khỏi bị vạ lây khi người khác đang dò. Đổi mật khẩu hoặc bấm đăng xuất các thiết bị khác thì mã cũ hết hiệu lực.

**Điểm phải chấp nhận:** đang bị tấn công mà bạn đăng nhập từ máy hoàn toàn mới thì có thể phải đợi tới giờ sau. Cần gấp thì chạy `pnpm account:reset-password:online` trên máy có dự án, lệnh này đặt lại luôn bộ đếm.

### 4.3 Giới hạn cho các phần còn lại

| Nhóm | Mỗi địa chỉ, hiện nay | Mỗi địa chỉ, mới | Trần chung, mới |
|---|---|---|---|
| Ghi lượt xem, đọc danh sách và chi tiết bài | 120 mỗi phút | 60 mỗi phút | 600 mỗi phút |
| Toàn bộ nội dung (`/snapshot`) | 30 mỗi phút | 10 mỗi phút, **và phải có khóa** | không có |
| Đăng nhập | 10 mỗi phút | giữ nguyên | lớp B ở trên |
| Quản trị | 300 mỗi phút | giữ nguyên | không có, vì phải đăng nhập trước |
| Kiểm tra sức khỏe | 120 mỗi phút | giữ nguyên | không có, vì Render dùng để biết API còn sống |

- `/snapshot` trả về toàn bộ bài viết trong một lần. Chỉ lúc tạo lại trang mới cần, nhưng hiện ai cũng gọi được, càng nhiều bài càng tốn băng thông. Sẽ đòi khóa `BUILD_KEY`.
- Chạm trần chung thì người đọc **không thấy gì khác**, vì trang bài viết là file tĩnh. Chỉ có việc đếm lượt xem tạm ngưng.

## 5. Đợt 2: Giám sát và thông báo

### 5.1 Những gì được coi là bất thường

| Mức | Chuyện xảy ra | Ngưỡng báo | Bạn nên làm |
|---|---|---|---|
| 🔴 Critical | Mã phiên cũ bị dùng lại, dấu hiệu phiên bị đánh cắp | 1 lần | Đăng xuất mọi thiết bị, đổi mật khẩu |
| 🔴 Critical | Lớp B bị chạm trần, tức là đang có người dò mật khẩu từ nhiều nơi | 1 lần | Không cần hoảng, họ đã bị chặn. Đừng đăng nhập ở máy lạ lúc này |
| 🟠 High | Đăng nhập thành công từ thiết bị mới | 1 lần | Không phải bạn thì đổi mật khẩu ngay |
| 🟠 High | Nhiều lần sai mật khẩu | 10 lần trong 15 phút | Xem có phải bạn gõ nhầm không |
| 🟠 High | API không đọc được địa chỉ người gọi | 20 lần trong 10 phút | Nhắn mình, có thể Render hoặc Cloudflare vừa đổi cách gửi |
| 🟡 Medium | Nhiều lượt bị chặn vì gọi quá nhanh | 300 lần trong 5 phút | Theo dõi. Kéo dài thì bật Under Attack ở Cloudflare |
| 🟡 Medium | Chạm trần chung của một nhóm API | 1 lần | Như trên |
| 🟡 Medium | Có người gõ cửa khu quản trị khi không có quyền | 50 lần trong 10 phút | Thường là robot dò quét, đã bị chặn |
| 🟡 Medium | API lỗi liên tục | 10 lỗi trong 5 phút | Nhắn mình kèm giờ xảy ra |
| 🟡 Medium | Bộ nhớ API gần đầy | Trên 400 MB trong 5 phút liền. Máy có 512 MB, bình thường dùng 70 đến 140 MB | Theo dõi, API có thể tự khởi động lại |
| ⚪ Low | Dọn thùng rác hoặc tạo lại trang bị lỗi | 1 lần | Bấm thử lại trong trang quản trị |

Các ngưỡng này là số khởi đầu, dựa trên web cá nhân ít người vào. Sau hai tuần xem lại một lần: báo quá nhiều thì nâng lên, im quá thì hạ xuống.

### 5.2 Web báo cho bạn thế nào

Chữ trên giao diện là tiếng Anh như phần còn lại của web.

1. **Chuông ở thanh bên:** hiện số thông báo chưa đọc. Bấm vào thấy danh sách mới nhất.
2. **Dải đỏ trên đầu mọi trang quản trị:** chỉ với mức Critical, nằm đó tới khi bạn bấm đã xem.
3. **Thẻ Security ở Overview:** trong 24 giờ qua có bao nhiêu lần sai mật khẩu, bao nhiêu lượt bị chặn, bao nhiêu lỗi. Có dòng địa chỉ của bạn theo máy chủ.
4. **Trang Security:** toàn bộ thông báo trong 90 ngày, mỗi cái ghi rõ chuyện gì, lúc nào, mấy lần, nên làm gì.
5. **Email:** với mức Critical và High, để bạn biết cả khi không mở web.

```text
┌──────────────────────────────────────────────────────────────┐
│ ● Someone is trying many passwords               [Mark read] │
│   30 failed sign-ins in one hour. New devices are paused     │
│   until 17:00. Your usual devices still work.                │
│   16:42 – 16:58                          View security  →    │
└──────────────────────────────────────────────────────────────┘
```

**Để không bị làm phiền:**

- Cùng một chuyện trong 60 phút thì gộp thành một thông báo và tăng số đếm.
- Cùng một chuyện chỉ gửi một email mỗi giờ, và tối đa 20 email mỗi ngày.
- Đăng nhập từ thiết bị quen không báo.

**Về riêng tư:** thông báo và email không ghi địa chỉ mạng của ai, chỉ ghi số lượng. Email không chứa khóa, mật khẩu hay link đăng nhập sẵn.

### 5.3 Vì sao chọn email

| Kênh | Nhận xét | Kết luận |
|---|---|---|
| Email qua Resend | Miễn phí 100 email mỗi ngày. Gửi tới chính email đăng ký thì không cần xác minh tên miền | **Đề xuất** |
| Telegram | Bị các nhà mạng Việt Nam chặn từ tháng 5/2025, dễ mất tin | Không chọn |
| Gửi email trực tiếp từ API (SMTP) | Render chặn cổng gửi email ở gói miễn phí | Không làm được |

### 5.4 Những thứ web không tự biết về mình

Web sập thì không thể tự báo là nó sập. Phần này nhờ bên ngoài:

| Công cụ | Báo khi | Bạn cần làm |
|---|---|---|
| **UptimeRobot** (miễn phí) | Trang web không mở được, kiểm tra 5 phút một lần | Tạo tài khoản, thêm một địa chỉ: `https://hieutrann.id.vn/build-info.json` |
| **Thông báo của Render** | Bản mới bị hỏng, dịch vụ gặp trục trặc | Bật mức *Only failure notifications* |
| **Cloudflare** (sau đợt 3) | Đang bị tấn công DDoS | Bật *HTTP DDoS Attack Alert*, gói miễn phí có |
| **GitHub Actions** | API không thức dậy được trong lần dọn hằng ngày | Đã có sẵn |

- UptimeRobot theo dõi file `build-info.json` chứ **không** theo dõi trang chủ: trang chủ 50 KB, 5 phút một lần thì tốn khoảng 432 MB mỗi tháng, gần 9% băng thông. File kia chưa tới 1 KB.
- **Đừng theo dõi API.** API sẽ không bao giờ ngủ và ăn hết giờ chạy miễn phí, 750 giờ mỗi tháng cho cả tài khoản.
- Web không tự đọc được băng thông đã dùng. Mỗi tuần bạn xem một lần ở mục **Metrics** của từng dịch vụ trên Render, hoặc bảo mình xem hộ.

## 6. Đợt 3: Cloudflare

### 6.1 Gói miễn phí cho gì

| Tính năng | Gói miễn phí | Mình dùng để |
|---|---|---|
| Giữ sẵn file tĩnh (JS, CSS, font, ảnh) | Có, tự động | Giảm băng thông Render |
| Luật chặn tự viết | 5 luật | Dùng 2 luật ở mục 6.3 |
| Luật giới hạn số lần gọi | 1 luật, đếm trong 10 giây, chặn 10 giây | Chặn gọi dồn vào `/api/` |
| Bộ luật chống lỗ hổng phổ biến | Có, bật sẵn | Giữ nguyên |
| Email báo DDoS | Có | Bật |
| Bot Fight Mode | Có | **Không bật**, lý do ở mục 6.4 |

Luật giới hạn của Cloudflare chỉ đếm trong 10 giây nên **không thay được đợt 1**. Kẻ dò mật khẩu chậm rãi vẫn đi qua nó.

### 6.2 Các bước chuyển

Làm vào lúc rảnh, đừng làm ngay trước khi cần khoe web. Mỗi bước chụp màn hình gửi mình xem trước khi bấm lưu.

**Bước 1. Chuẩn bị**
- [ ] Mình ghi lại toàn bộ bản ghi DNS đang có ở PA Vietnam, gồm cả bản ghi email.
- [ ] Xem PA có đang bật DNSSEC không. Có thì tắt trước. Đổi máy chủ tên miền khi DNSSEC còn bật có thể làm web không mở được.

**Bước 2. Thêm tên miền vào Cloudflare**
- [ ] Tạo tài khoản tại <https://dash.cloudflare.com/sign-up>, bật xác thực 2 lớp ngay.
- [ ] **Onboard a domain**, nhập `hieutrann.id.vn`, chọn gói **Free**.
- [ ] So danh sách bản ghi Cloudflare tự tìm được với danh sách ở bước 1. Thiếu cái nào thì thêm.

| Loại | Tên | Trỏ tới | Đám mây |
|---|---|---|---|
| CNAME | `@` | `hieutran-web.onrender.com` | Xám |
| CNAME | `www` | `hieutran-web.onrender.com` | Xám |
| CNAME | `api` | `hieutran-api.onrender.com` | Xám |
| MX, TXT | như cũ | như cũ | Xám, luôn luôn |

- [ ] Xóa mọi bản ghi `AAAA`, vì Render chưa hỗ trợ IPv6.
- [ ] **SSL/TLS > Overview**: chọn **Full**. Để *Flexible* thì web có thể bị chuyển hướng vòng lặp.

**Bước 3. Đổi máy chủ tên miền ở PA Vietnam**
- [ ] Thay `ns1.dotvndns.vn`, `ns2.dotvndns.vn` bằng hai tên Cloudflare cho.
- [ ] Đợi Cloudflare gửi email báo đã kích hoạt. Thường trong ngày, lâu nhất khoảng 72 giờ. Trong lúc đợi web vẫn chạy, vì hai bên trỏ về cùng một chỗ.

**Bước 4. Bật lớp bảo vệ**
- [ ] Trên Render, thêm `api.hieutrann.id.vn` vào `hieutran-api`. Đợi mọi tên miền có chứng chỉ hợp lệ.
- [ ] Đổi đám mây của `@`, `www`, `api` sang **cam**. Từ lúc này Cloudflare mới thật sự đứng chắn.
- [ ] Mình đưa bản dùng địa chỉ API mới lên, rồi chạy `pnpm check:online`.
- [ ] Bạn thử: mở web, đăng nhập, tải một ảnh, hỏi trợ lý một câu, đăng một bài nháp.
- [ ] Đo lại địa chỉ người truy cập như mục 4.1, vì đường đi đã khác.

**Bước 5. Đóng cửa sau**
- [ ] Tắt địa chỉ `onrender.com` của cả hai dịch vụ. Không tắt thì ai biết địa chỉ đó cứ gọi thẳng, khỏi qua Cloudflare.
- [ ] Bật lại DNSSEC, lần này từ Cloudflare.

**Quay lại khi có sự cố:** đổi đám mây về xám là Cloudflare đứng sang một bên. Tệ hơn nữa thì trả máy chủ tên miền về PA Vietnam. Địa chỉ `onrender.com` bật lại được bất cứ lúc nào.

### 6.3 Các luật sẽ đặt

| Luật | Điều kiện | Hành động |
|---|---|---|
| Giới hạn | Đường dẫn bắt đầu bằng `/api/`, quá 50 lần trong 10 giây từ một địa chỉ | Chặn 10 giây |
| Chặn dò quét | Đường dẫn bắt đầu bằng `/.env`, `/.git`, `/wp-`, hoặc kết thúc bằng `.php` | Chặn |
| Hỏi thêm ở khu quản trị | Đường dẫn bắt đầu bằng `/admin` và nơi truy cập không phải Việt Nam | Kiểm tra trình duyệt, không chặn hẳn |

Web không có trang nào trùng với các đường dẫn dò quét, nên chặn không ảnh hưởng người đọc. Luật thứ ba vẫn cho bạn vào khi ở nước ngoài hoặc dùng VPN, chỉ mất thêm vài giây.

### 6.4 Những thứ cố ý không bật

- **Bot Fight Mode:** không tạo ngoại lệ được. Nó có thể chặn nhầm lúc Render đọc nội dung để tạo lại trang, lịch dọn trên GitHub và UptimeRobot.
- **Under Attack Mode:** chỉ bật khi đang bị đánh thật. Người đọc phải đợi tới 5 giây trước khi vào, và việc tạo lại trang có thể hỏng trong lúc bật.
- **Giữ sẵn trang HTML:** bài vừa sửa hay gỡ sẽ còn hiện bản cũ. Tính năng gỡ bài gấp quan trọng hơn.

## 7. Phần kỹ thuật

> **Cho người viết code:** làm lần lượt từng việc, viết test trước, mỗi việc một commit. Mỗi việc xong thì chạy `pnpm check` và `pnpm quality`. Reviewer không phải là người viết.

**Ràng buộc chung**

- Không thêm thư viện. TypeScript strict. Chữ giao diện tiếng Anh, chú thích và tên test tiếng Việt.
- File tối đa 200 dòng, hàm 40, component 100, độ phức tạp 8, 3 tham số, class 10 thành viên.
- Không ghi địa chỉ mạng, khóa, mật khẩu, mã thiết bị vào log, database hay email.
- Không test nào tấn công web thật.

**Năm tình huống dễ bị bỏ sót, phải có test**

1. Header địa chỉ thiếu hoặc là chữ rác: dồn chung vào một khóa `unknown`, không được bỏ qua giới hạn.
2. Hàng trăm yêu cầu đăng nhập tới cùng lúc: tổng số lần so mật khẩu vẫn không quá giới hạn.
3. Chủ trang ở thiết bị quen trong lúc lớp B đã chạm trần: vẫn đăng nhập được.
4. Gửi email lỗi hoặc treo: yêu cầu của người dùng không bị chậm, thông báo trong web vẫn có.
5. Kẻ tấn công cố tạo thật nhiều thông báo: số document trong database không tăng theo.

### T-53. Nhận địa chỉ từ header tin cậy

- Tạo `apps/api/src/middlewares/identify-client.ts`, sửa `app.ts`, `config/env.ts`, `rate-limit.ts`, `auth.controller.ts`, `stats.controller.ts`, `request-context.ts`, `render.yaml`.
- Biến mới `CLIENT_IP_HEADER`: để trống hoặc `cf-connecting-ip`. Trống thì dùng `req.ip` như cũ, để chạy trên máy.
- Cung cấp: `identifyClient(header: string | null): RequestHandler`, `clientOf(res: Response): { key: string; hasAddress: boolean }`. Mọi nơi khác chỉ dùng `clientOf`, không đọc `req.ip` nữa.
- [ ] Test: header `203.0.113.9` thì khóa là `203.0.113.9`; IPv6 gom theo `/64`; header `abc`, rỗng, hoặc hai địa chỉ thì khóa là `unknown`; đổi `X-Forwarded-For` liên tục không đổi được khóa.
- [ ] Bỏ `cloudflareIp` và `forwardedFor` khỏi log debug, vì không còn cần đo.
- **Đạt khi:** hai địa chỉ khác nhau có bộ đếm riêng, một địa chỉ luôn chỉ có một bộ đếm.

### T-54. Thiết bị quen

- Tạo `entities/known-device.ts`, `interfaces/known-device-repository.ts`, `repositories/mongo-known-device-repository.ts`, `services/known-device.service.ts`.
- Collection `known_devices`: `tokenHash` (SHA-256, duy nhất), `lastUsedAt`, `expiresAt` (TTL). Tối đa 10 thiết bị, thêm cái thứ 11 thì bỏ cái lâu không dùng nhất.
- Cookie `known_device`: 32 byte ngẫu nhiên, `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/auth`, 180 ngày.
- Cung cấp: `recognize(token: string | null): Promise<string | null>` trả mã thiết bị, `remember(): Promise<string>` trả token mới, `forgetAll(exceptId?: string): Promise<void>`.
- Cấp cookie khi đăng nhập đúng, và khi gia hạn phiên thành công mà chưa có, để thiết bị đang đăng nhập không phải đăng nhập lại.
- [ ] Test: có cookie mà sai mật khẩu vẫn bị từ chối; đặt lại mật khẩu và đăng xuất thiết bị khác làm cookie hết hiệu lực; database chỉ có bản băm.
- [ ] Không đưa `known_devices` vào bản sao lưu.

### T-55. Ba lớp chống dò mật khẩu

- Sửa `password-check.service.ts`, `auth.service.ts`, `auth-attempt-repository.ts` và bản Mongo. Tạo `services/login-guard.service.ts` để `PasswordCheckService` không phải ôm thêm việc.
- Cung cấp: `LoginGuard.reserve(caller: { client: string; deviceId: string | null }): Promise<{ attemptsLeft: number }>`, ném `TOO_MANY_ATTEMPTS` kèm `retryAfterSeconds`; `LoginGuard.succeeded(caller): Promise<void>`.
- Khóa đếm: `login:<client>`, `login-device:<deviceId>`, `login-strangers`. Lớp B trừ lượt **trước** khi so mật khẩu, bằng một lệnh nguyên tử như lớp A.
- `auth_attempts` thêm `strikes` và `strikesUntil`. Bậc khóa địa chỉ lạ: 15 phút, 1 giờ, 6 giờ, 24 giờ. Bậc thiết bị quen: 15 phút, 1 giờ.
- Hàng đợi so mật khẩu: thiết bị lạ được tối đa 1 lượt chạy và 10 lượt chờ, chừa 1 lượt chạy cho thiết bị quen.
- [ ] Test đơn vị: từng bậc khóa; hết 24 giờ không tái phạm thì về bậc đầu; đăng nhập đúng không xóa bộ đếm `login-strangers`.
- [ ] Test với MongoDB thật: 200 yêu cầu cùng lúc từ 200 địa chỉ, đúng 30 lần được so mật khẩu.
- [ ] Lệnh đặt lại mật khẩu xóa cả ba loại khóa.

### T-56. Mức mới, trần chung và khóa cho snapshot

- Sửa `rate-limit.ts` theo bảng 4.3, mỗi dòng có `limit` và `ceiling` tùy chọn. Tạo `middlewares/require-build-key.ts`, dùng chung hàm so khóa với `require-cleanup-key.ts`.
- Biến mới `BUILD_KEY` cho cả hai dịch vụ, tối thiểu 43 ký tự, khác `CLEANUP_KEY` và `ACCESS_TOKEN_SECRET`. Header `X-Build-Key`. `read-snapshot.ts` gửi khóa này.
- API chưa đặt `BUILD_KEY` thì vẫn mở như cũ và ghi một dòng cảnh báo. Nhờ vậy đưa lên theo thứ tự nào cũng không làm hỏng việc tạo trang.
- [ ] Test: thiếu khóa hoặc sai khóa trả `401`; chạm trần chung thì địa chỉ mới cũng nhận `429`; người đang có phiên quản trị không bị ảnh hưởng.
- [ ] Bản build không để lộ `BUILD_KEY`: tìm chuỗi khóa thử trong thư mục build phải không thấy.

### T-57. Bộ giám sát

- Tạo `entities/security-alert.ts`, `services/security-monitor.service.ts`, `interfaces/security-alert-repository.ts`, `repositories/mongo-security-alert-repository.ts`, `config/alert-rules.ts`.
- `alert-rules.ts` là bảng ở mục 5.1: `{ kind, severity, threshold, windowMs }`. Đổi ngưỡng chỉ sửa file này.
- Collection `security_alerts`: `kind`, `severity`, `count`, `firstAt`, `lastAt`, `readAt`, `expiresAt` (TTL 90 ngày).
- Cung cấp: `SecurityMonitor.note(kind: AlertKind): void`. Không trả Promise và không bao giờ ném lỗi, nên nơi gọi không bị ảnh hưởng.
- Đếm trong bộ nhớ, đủ ngưỡng mới ghi database. Đang có thông báo cùng loại trong 60 phút thì tăng `count`, ghi tối đa một lần mỗi phút cho mỗi loại.
- Nơi gọi `note`: `errorHandler` (429, 401 ở khu quản trị, 5xx), `LoginGuard`, `SessionService` khi mã cũ bị dùng lại, `CleanupService`, `SiteBuildService`, `identifyClient`, và một bộ hẹn giờ 1 phút xem bộ nhớ.
- [ ] Test: đúng ngưỡng thì có một thông báo, dưới ngưỡng thì không; 100.000 lần `note` cùng loại trong một giờ chỉ có một document; database hỏng thì `note` không ném lỗi.

### T-58. API và giao diện thông báo

- Hợp đồng mới trong `packages/shared/src/contracts/security.ts`:

| API | Trả về |
|---|---|
| `GET /api/admin/security/summary` | `{ address, unread, worstUnread, last24h: { failedLogins, blockedRequests, serverErrors } }` |
| `GET /api/admin/security/alerts?page=` | Danh sách thông báo, mới trước |
| `POST /api/admin/security/alerts/read` | Nhận `{ ids }` hoặc `{ all: true }`, trả `204` |
| `POST /api/admin/security/alerts/test` | Gửi thử một thông báo và một email, trả `202` |

- `last24h` cộng từ số đếm mỗi giờ lưu trong `security_counts` (TTL 7 ngày), để API ngủ dậy không mất số.
- Web: `features/security/` gồm `alert-bell.tsx`, `critical-banner.tsx`, `security-card.tsx`, `alert-list.tsx`, `describe-alert.ts`; trang `pages/admin/security.tsx`; thêm mục **Security** vào thanh bên.
- Hỏi lại mỗi 60 giây, chỉ khi tab đang hiện. Không có thao tác nào trong 10 phút thì dừng hỏi, để API còn ngủ được.
- [ ] Test: dải đỏ chỉ có với mức Critical chưa đọc; đọc rồi thì mất; mỗi loại thông báo đều có câu mô tả và việc nên làm.
- [ ] Trình đọc màn hình đọc được số chưa đọc. Mức nặng nhẹ có chữ, không chỉ phân biệt bằng màu.

### T-59. Gửi email

- Tạo `interfaces/alert-sender.ts`, `repositories/resend-alert-sender.ts`, `repositories/silent-alert-sender.ts`.
- Biến mới `RESEND_API_KEY` và `ALERT_EMAIL_TO`. Thiếu một trong hai thì không gửi, web vẫn chạy.
- Cung cấp: `AlertSender.send(alert: SecurityAlert): Promise<void>`. Gọi bằng `fetch`, đợi tối đa 10 giây, thử lại một lần.
- Chỉ gửi Critical và High. Mỗi loại một email mỗi giờ, tối đa 20 email mỗi ngày.
- [ ] Test với máy chủ giả: đúng giới hạn; máy chủ treo thì yêu cầu gốc vẫn trả lời ngay; log không có khóa và không có địa chỉ email.

### T-60. Dùng địa chỉ API mới và đóng `onrender.com`

- Đổi `hieutran-api.onrender.com` thành `api.hieutrann.id.vn` ở `render.yaml` (`SNAPSHOT_URL`, rewrite `/api/*`, Content-Security-Policy), `apps/web/scripts/site-hosting.ts`, nơi trợ lý gọi thẳng API, biến `API_URL` trên GitHub, và tài liệu.
- Bước 5 của mục 6.2: thêm `renderSubdomainPolicy: disabled` cho hai dịch vụ. Tách thành commit riêng, chỉ làm sau khi địa chỉ mới đã chạy ổn.
- [ ] `check-online.mjs` thêm hai điều: địa chỉ `onrender.com` trả `404`, và `/snapshot` không có khóa trả `401`.

### T-61. Bộ thử tấn công cố định

- Tạo `apps/api/tests/unit/attacks.test.ts` từ các mẫu đã thử ngày 28/12: toán tử MongoDB, mảng thay cho chữ, `__proto__`, token `alg: none`, JSON lồng 200.000 tầng, body 5 MB, gọi dồn từ một và nhiều địa chỉ.
- [ ] Chạy trong `pnpm check`, nên lần sửa code nào làm hở lại thì Render không đưa bản đó lên.

**Thứ tự:** T-53 → T-54 → T-55 → T-56 → T-61 (đợt 1). T-57 → T-58 → T-59 (đợt 2). T-60 (đợt 3).

## 8. Kiểm tra trên web thật

**Sau đợt 1**
- [ ] Địa chỉ web hiện ra đúng bằng địa chỉ thật của bạn, thử cả Wi-Fi và 4G.
- [ ] Gọi mục giới hạn 6 lần: lần 7 trở đi bị chặn hết.
- [ ] Ở cửa sổ ẩn danh, nhập sai 5 lần: cửa sổ đó bị khóa, cửa sổ thường của bạn vẫn đăng nhập được.
- [ ] Đăng một bài: trang công khai vẫn tự cập nhật.

**Sau đợt 2**
- [ ] Bấm **Send test alert**: chuông tăng một, email tới trong vài phút.
- [ ] Đăng nhập bằng điện thoại lần đầu: có thông báo thiết bị mới.
- [ ] Tạm dừng theo dõi rồi bật lại ở UptimeRobot để chắc là email của nó tới được bạn.

**Sau đợt 3**
- [ ] Mở lại một file trong `/assets/`: header `cf-cache-status` là `HIT`.
- [ ] `https://hieutrann.id.vn/.env` bị chặn. `https://hieutran-api.onrender.com/api/health` trả `404`.
- [ ] Email của tên miền vẫn nhận được, nếu bạn có dùng.

## 9. Rủi ro và phần không che được

| Rủi ro | Xử lý |
|---|---|
| Web không mở được trong lúc chuyển DNS | Chép đủ bản ghi trước khi đổi, hai bên trỏ cùng một chỗ, có cách quay lại ở mục 6.2 |
| Bạn tự khóa mình ra ngoài | Thiết bị quen có bộ đếm riêng, có lệnh đặt lại từ máy có dự án |
| Báo nhầm nhiều, rồi bạn bỏ qua luôn | Gộp thông báo, giới hạn email, xem lại ngưỡng sau hai tuần |
| API ngủ hoặc khởi động lại thì số đang đếm dở bị mất | Bộ đếm mật khẩu và các thông báo nằm trong database nên không mất. Phần còn lại chấp nhận được |
| Kẻ tấn công gọi thẳng địa chỉ IP của Render, né Cloudflare của bạn | Không chặn được hoàn toàn ở gói miễn phí. API vẫn tự giới hạn |
| Đánh cạn băng thông bằng rất nhiều máy | Cloudflare giảm phần lớn, không hết. Tệ nhất là web nghỉ tới đầu tháng, bài viết vẫn an toàn trong database |
| Mật khẩu bị lộ | Giới hạn số lần thử không giúp được. Cần **đăng nhập 2 lớp**, đề xuất làm ngay sau kế hoạch này |

**Ngoài phạm vi:** đăng nhập 2 lớp, tự dò lỗ hổng thư viện, CAPTCHA, máy chủ riêng, dịch vụ chống DDoS trả tiền.

**Điểm nhỏ còn lại sau khi review đợt 1, chưa sửa vì hậu quả thấp:**

- Bấm đăng xuất thiết bị khác đúng lúc thiết bị đó đang gia hạn phiên: phiên vẫn bị hủy, nhưng mã thiết bị quen của nó có thể còn. Nó chỉ được 5 lần thử mỗi đợt như một thiết bị quen, và vẫn cần mật khẩu.
- Người có hơn 50.000 mạng IPv6 làm đầy được bộ đếm của khu quản trị, khiến địa chỉ mới phải đợi tới hết phút đó.

## 10. Cần bạn chốt

| # | Câu hỏi | Đề xuất của mình |
|---|---|---|
| 1 | Làm cả ba đợt, hay chỉ đợt 1 trước? | Cả ba, theo thứ tự |
| 2 | Có gửi email khi việc nặng không? | Có, qua Resend. Bạn tạo tài khoản bằng email muốn nhận tin |
| 3 | Dùng địa chỉ `api.hieutrann.id.vn`? Gói Render miễn phí gồm 2 tên miền cho cả tài khoản, cái thứ ba 0,25 USD mỗi tháng. Tài liệu không nói `www` có bị tính không | Có. Trước khi bấm, mình cùng bạn xem Render ghi bao nhiêu. Phải trả thêm mà bạn không muốn thì bỏ `api`, giữ các phần còn lại |
| 4 | Hỏi thêm khi vào `/admin` từ ngoài Việt Nam? | Có |
| 5 | Thêm 3 collection: `known_devices`, `security_alerts`, `security_counts`, và 2 trường ở `auth_attempts` | Duyệt cùng kế hoạch |

**Việc của bạn, gom lại một chỗ**
- [ ] [Nối GitHub](https://claude.ai/customize/connectors/integration-github), hoặc tự push khi mình gửi file.
- [ ] Đợt 1: thêm `CLIENT_IP_HEADER` và `BUILD_KEY` trên Render.
- [ ] Đợt 2: tạo tài khoản Resend và UptimeRobot, bật thông báo của Render.
- [ ] Đợt 3: tạo tài khoản Cloudflare, đổi máy chủ tên miền ở PA Vietnam.

Khóa và mật khẩu chỉ nhập thẳng vào Render hay trang của dịch vụ, **không gửi vào khung chat**.

## 11. Nguồn

Xem ngày 28/12/2026. Hạn mức của các gói miễn phí hay thay đổi, nên kiểm lại trước khi làm từng đợt.

- Render: [gói miễn phí](https://render.com/docs/free), [so sánh các gói và băng thông](https://render.com/articles/render-hobby-vs-pro-vs-scale), [tên miền và tắt onrender.com](https://render.com/docs/custom-domains), [dùng với Cloudflare](https://render.com/docs/configure-cloudflare-dns), [chống DDoS](https://render.com/docs/ddos-protection), [thông báo](https://render.com/docs/notifications), [địa chỉ người truy cập khi chuyển tiếp từ trang tĩnh](https://render.com/articles/how-to-proxy-analytics-through-your-own-domain)
- Header địa chỉ trên Render, do người khác thử: [header-test](https://github.com/johnbeynon/header-test)
- Cloudflare: [header](https://developers.cloudflare.com/fundamentals/reference/http-headers/), [luật giới hạn](https://developers.cloudflare.com/waf/rate-limiting-rules/), [luật tự viết](https://developers.cloudflare.com/waf/custom-rules/), [Bot Fight Mode](https://developers.cloudflare.com/waf/feature-interoperability), [Under Attack](https://developers.cloudflare.com/fundamentals/reference/under-attack-mode/), [các loại thông báo](https://developers.cloudflare.com/notifications/notification-available/), [chuyển tên miền](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/), [file nào được giữ sẵn](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)
- OWASP: [device cookies](https://owasp.org/www-community/Slow_Down_Online_Guessing_Attacks_with_Device_Cookies), [ghi nhật ký](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- Resend: [giá](https://resend.com/pricing.md), [gửi tới email của chính mình](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain). UptimeRobot: [gói miễn phí](https://uptimerobot.com/free-uptime-monitoring/)
- Telegram ở Việt Nam: [Cục Viễn thông yêu cầu chặn, 21/5/2025](https://vietnamspot.ru/en/blog/vietnam-telegram-block), [đo trên VNPT và Viettel](https://explorer.ooni.org/findings/382823169800)
