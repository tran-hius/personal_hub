# SPEC: Đăng nhập 2 lớp, đổi mật khẩu trên web, xử lý nhanh từ cảnh báo

- Ngày: 29/12/2026
- Trạng thái: bạn bảo làm luôn và không hỏi thêm. Những chỗ ghi **(mình chọn)** là quyết định của mình, bạn đổi được.
- Kế hoạch viết code: [plans/2026-12-29-dang-nhap-2-lop.md](../plans/2026-12-29-dang-nhap-2-lop.md)

## 1. Vì sao làm

Hiện chỉ cần mật khẩu là vào được trang quản trị. Mật khẩu bị lộ thì mọi giới hạn số lần thử đều vô ích. Khi có cảnh báo, bạn lại phải mở máy có dự án và chạy lệnh mới đổi được mật khẩu.

Xong việc này thì: lộ mật khẩu vẫn không ai vào được, và bạn xử lý được mọi cảnh báo bằng điện thoại.

## 2. Phạm vi

**Làm**
1. Đăng nhập 2 lớp bằng mã 6 số của ứng dụng xác thực (Google Authenticator, Microsoft Authenticator, 1Password...).
2. 10 mã dự phòng, mỗi mã dùng một lần, cho lúc mất điện thoại.
3. Đổi mật khẩu ngay trong trang **Security**.
4. Nút xử lý ngay trong từng cảnh báo.
5. Lệnh tắt 2 lớp trên máy có dự án, cho lúc mất cả điện thoại lẫn mã dự phòng.

**Không làm:** gửi mã qua SMS hay email, passkey, "nhớ thiết bị này", quên mật khẩu qua email. Không thêm thư viện nào.

**Điều tuyệt đối tránh:** tự khóa bạn ra ngoài. Vì vậy 2 lớp **mặc định tắt**, chỉ bật khi bạn đã nhập đúng một mã, và luôn còn lệnh tắt.

## 3. Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| **Mã 6 số (TOTP)**, chọn | Miễn phí, chạy cả khi mất mạng, tự viết được bằng thư viện có sẵn của Node | Trang giả mạo vẫn lừa được bạn gõ mã |
| Passkey | Chống được trang giả mạo | Tự viết rất dễ sai, cần thư viện. Để sau |
| Mã qua email | Không cần ứng dụng | Phụ thuộc dịch vụ ngoài. Mất email là mất hết |

## 4. Bạn thấy gì

**Bật:** trang Security, mục **Two-step sign-in**, bấm **Turn on**. Quét mã QR (hoặc chép khóa, hoặc bấm link nếu đang dùng điện thoại), nhập mật khẩu và mã 6 số. Xong thì hiện 10 mã dự phòng **một lần duy nhất**, có nút chép và tải về.

**Đăng nhập:** nhập tên và mật khẩu như cũ. Đúng thì hỏi thêm mã 6 số, có link đổi sang mã dự phòng.

**Đổi mật khẩu:** mục **Change password**: mật khẩu cũ, mật khẩu mới từ 12 ký tự, nhập lại, và mã 6 số nếu đang bật 2 lớp. Đổi xong thì mọi thiết bị khác bị đăng xuất, thiết bị đang dùng thì không.

**Trong cảnh báo:**

| Cảnh báo | Nút |
|---|---|
| Máy mới đăng nhập, mã phiên cũ bị dùng lại, sai mã 2 lớp, mật khẩu vừa đổi, 2 lớp vừa tắt | **Sign out other devices**, **Change password** |
| Trang công khai không cập nhật được | **Open Overview** |
| Dọn thùng rác lỗi | **Open Trash** |

## 5. Quy tắc

- **BR-20.** Chưa đúng mật khẩu thì không bao giờ biết tài khoản có bật 2 lớp hay không.
- **BR-21.** Mã sai một bước 30 giây về hai phía vẫn nhận, để lệch giờ nhẹ không sao. Mỗi mã chỉ dùng được một lần, kể cả gửi hai yêu cầu cùng lúc.
- **BR-22.** Sai mã 5 lần thì khóa 15 phút, tái phạm 1, 6, 24 giờ. Mỗi lần sai được nhớ 24 giờ, nên dò thật chậm cũng không né được. Mọi máy lạ dùng chung một bộ đếm, máy quen có bộ đếm riêng. Đúng mật khẩu không xóa bộ đếm này. Người đã biết mật khẩu vì thế chỉ có khoảng 1% cơ hội đoán trúng mã trong cả năm, và bạn được báo từ lần sai thứ ba trong mỗi lượt.
- **BR-23.** Bật, tắt, tạo lại mã dự phòng và đổi mật khẩu đều phải nhập lại mật khẩu. Đang bật 2 lớp thì phải thêm mã. Sai 5 lần thì khóa 15 phút, không ảnh hưởng việc viết bài.
- **BR-24.** Bật 2 lớp hoặc đổi mật khẩu thì các thiết bị khác bị đăng xuất, trong cùng một transaction. **(mình chọn)**
- **BR-28.** Đúng mật khẩu từ máy lạ mà không qua được mã thì luôn ghi vào nhật ký, kể cả khi dừng ở bước hỏi mã.
- **BR-29.** Đổi mật khẩu trên web thì mở khóa mọi bộ đếm, vì kẻ biết mật khẩu cũ có thể đã cố tình làm khóa.
- **BR-25.** Khóa bí mật được mã hóa trước khi ghi database. Mã dự phòng chỉ lưu bản băm có khóa. Cả hai không bao giờ có trong log, nhật ký, email hay bản sao lưu.
- **BR-26.** Đổi `ACCESS_TOKEN_SECRET` thì khóa 2 lớp không đọc được nữa, phải chạy lệnh tắt rồi bật lại.
- **BR-27.** Đặt lại mật khẩu bằng lệnh thì **không** tắt 2 lớp. Tắt 2 lớp có lệnh riêng. **(mình chọn)**

**Cảnh báo mới**

| Loại | Mức | Khi nào |
|---|---|---|
| `wrong_codes` | Critical | Đúng mật khẩu mà sai mã từ lần thứ ba: mật khẩu có thể đã lộ |
| `password_changed` | High | Mỗi lần đổi mật khẩu trên web |
| `two_factor_off` | High | Mỗi lần tắt 2 lớp trên web |

## 6. Dữ liệu và API

`admins` thêm một trường `twoFactor`: `null` hoặc `{ sealedSecret, recoveryHashes, lastStep, enabledAt }`. Document cũ thiếu trường này thì coi là `null`, không cần chuyển đổi.

| API | Nhận | Trả |
|---|---|---|
| `POST /api/auth/login` | thêm `code` tùy chọn | `TWO_FACTOR_REQUIRED` (401) khi thiếu mã, `TWO_FACTOR_INCORRECT` (403) kèm số lượt còn lại |
| `GET /api/admin/account/two-factor` | | `{ enabledAt, recoveryCodesLeft }` |
| `POST /api/admin/account/two-factor/setup` | | `{ secret, uri }`, chưa lưu gì |
| `POST /api/admin/account/two-factor/enable` | `{ password, secret, code }` | `{ recoveryCodes }` |
| `POST /api/admin/account/two-factor/recovery-codes` | `{ password, code }` | `{ recoveryCodes }`, mã cũ hết dùng được |
| `POST /api/admin/account/two-factor/disable` | `{ password, code }` | `204` |
| `POST /api/admin/account/password` | `{ currentPassword, newPassword, code? }` | `204` |

## 7. Đạt khi

- **AC-47.** Bật 2 lớp rồi đăng xuất: chỉ có mật khẩu thì không vào được, thêm mã thì vào được, dùng lại đúng mã đó thì không.
- **AC-48.** Mỗi mã dự phòng vào được đúng một lần.
- **AC-49.** Người biết mật khẩu thử mã từ 100 địa chỉ khác nhau: vẫn chỉ được 5 lần, và có cảnh báo Critical.
- **AC-50.** Đổi mật khẩu trên web: mật khẩu cũ hết dùng được, thiết bị khác bị đăng xuất, thiết bị đang dùng thì không.
- **AC-51.** Mã QR đọc được bằng một bộ đọc QR độc lập.
- **AC-52.** Mất hết thì chạy lệnh tắt 2 lớp là đăng nhập lại được bằng mật khẩu.

## 8. Kết quả review

Một agent độc lập soi phần này và tìm được sáu điểm. Mỗi điểm có một test tái hiện, xem nó hỏng rồi mới sửa.

| Mức | Điểm | Cách sửa |
|---|---|---|
| Cao | Đang đăng nhập dở bằng mỗi mật khẩu đúng lúc bật 2 lớp thì vẫn vào được | Lúc mở phiên, kiểm tra lại cả mật khẩu lẫn khóa 2 lớp trong transaction |
| Cao | Gõ hai mã rồi nghỉ 15 phút thì dò mãi không bị khóa, không bị báo | Nhớ lần sai 24 giờ, báo theo bộ đếm trong database |
| Trung bình | Kẻ từng vào được rồi tự đăng xuất vẫn giữ làn riêng của "máy quen" | Luôn quên mọi máy quen khi bật 2 lớp, đổi mật khẩu, đăng xuất máy khác |
| Trung bình | Đổi mật khẩu xong, máy khác của bạn vẫn bị khóa phần mã | Đổi mật khẩu thì mở khóa hết |
| Thấp | Hai cửa sổ cùng bật thì một bộ mã dự phòng là đồ bỏ | Chỉ một cửa sổ thành công |
| Thấp | Đúng mật khẩu rồi dừng lại thì không để lại dấu vết | Ghi nhật ký |

**Chấp nhận:** mã đã dùng cho một việc mà việc đó bị lỗi giữa chừng thì mất, phải đợi mã sau. Người dò kiên nhẫn cả năm vẫn còn khoảng 1% cơ hội, nhưng bạn được báo rất nhiều lần trước đó và chỉ cần đổi mật khẩu.
