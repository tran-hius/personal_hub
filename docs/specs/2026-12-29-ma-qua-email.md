# SPEC: Mã đăng nhập qua email

- Ngày: 29/12/2026. Bổ sung cho [đăng nhập 2 lớp](2026-12-29-dang-nhap-2-lop.md).
- Trạng thái: bạn chọn làm email OTP và bỏ đăng nhập bằng Google. Chỗ ghi **(mình chọn)** thì bạn đổi được.

## 1. Bạn được gì

Đăng nhập 2 lớp mà không cần cài ứng dụng: nhập mật khẩu xong, web gửi mã 6 số vào email của bạn. Ai đã dùng ứng dụng thì có thêm nút **Email me a code** cho lúc không có điện thoại bên cạnh.

Email chỉ gửi tới **một địa chỉ của bạn**, đặt sẵn trên Render. Không ai đổi được địa chỉ này từ trang web.

## 2. Cách đã cân nhắc

| Cách | Vì sao |
|---|---|
| **Mã email là lớp thứ hai**, sau mật khẩu. Chọn | Kẻ chiếm được email vẫn cần mật khẩu |
| Mã email thay hẳn mật khẩu | Mất email là mất luôn trang quản trị |
| Link bấm vào là đăng nhập | Trình quét thư của email hay tự bấm link trước bạn |

## 3. Quy tắc

- **BR-30.** Chỉ gửi mã sau khi đúng mật khẩu, hoặc khi đang đăng nhập.
- **BR-31.** Mã có 6 số, sống 10 phút, dùng một lần. Xin mã mới thì mã cũ hết dùng được. Database chỉ giữ bản băm có khóa.
- **BR-32.** Gửi hỏng thì mã nhận trước đó vẫn dùng được. Sai mã tính chung bộ đếm 5 lần với mã của ứng dụng (BR-22).
- **BR-33.** Máy lạ xin được 5 mã mỗi giờ và 20 mã mỗi ngày, máy quen có phần riêng 5 mã mỗi giờ. Mã của máy lạ và mã của máy quen nằm ở hai chỗ, máy này không dùng được mã của máy kia. Nhờ vậy kẻ biết mật khẩu không làm ngập hộp thư, không dùng hết phần của bạn, và không làm hỏng mã bạn vừa nhận. Đăng nhập được thì các lần xin mã trước đó không tính nữa. Máy lạ xin mã với mật khẩu đúng luôn để lại dấu vết trong nhật ký.
- **BR-34.** Email ghi rõ: nếu không phải bạn vừa đăng nhập thì có người biết mật khẩu của bạn, hãy đổi ngay.
- **BR-35.** Chưa cài email trên Render thì các nút này không hiện, mọi thứ chạy như cũ.
- **BR-36.** Bật 2 lớp bằng email cũng phải nhập đúng một mã trước, và cũng có 10 mã dự phòng. Dịch vụ email hỏng thì vẫn vào được bằng mã dự phòng hoặc lệnh tắt.

## 4. Dữ liệu và API

- `admins.twoFactor.sealedSecret` có thể là `null`: đang dùng email, không có ứng dụng.
- `admins.emailCodes`: `{ known, strangers }`, mỗi chỗ một mã `{ hash, expiresAt }`.
- Biến `ALERT_EMAIL_TO` đổi tên thành `OWNER_EMAIL`, vì giờ dùng cho cả cảnh báo lẫn mã đăng nhập. **(mình chọn, biến này chưa ai đặt nên không ảnh hưởng gì)**

| API | Nhận | Trả |
|---|---|---|
| `POST /api/auth/email-code` | `{ username, password }` | `204`, mã nằm trong email |
| `POST /api/admin/account/two-factor/email-code` | | `204` |
| `POST /api/admin/account/two-factor/enable-email` | `{ password, code }` | `{ recoveryCodes }` |
| `GET /api/admin/account/two-factor` | | thêm `hasApp`, `canEmail` |
| `TWO_FACTOR_REQUIRED` | | `details` là `{ hasApp, hasEmail }`, để web biết hiện nút nào |

## 5. Đạt khi

- **AC-53.** Bật bằng email, đăng xuất, đăng nhập: email có mã, nhập vào thì vào được, dùng lại thì không.
- **AC-54.** Mã quá 10 phút, mã đã bị thay, mã của lần trước đều bị từ chối.
- **AC-55.** Xin mã 6 lần trong một giờ thì lần thứ 6 bị chặn, máy quen vẫn xin được.
- **AC-56.** Sai mật khẩu thì không có email nào được gửi, và lời báo lỗi giống hệt lúc đăng nhập sai.
- **AC-57.** Dịch vụ email hỏng: báo rõ, mã dự phòng vẫn dùng được.

## 6. Kế hoạch viết code

Viết test trước, xem hỏng rồi mới viết code.

1. **Hợp đồng và lưu trữ.** Mã lỗi `EMAIL_NOT_CONFIGURED`, `TWO_FACTOR_REQUIRED` có `details`. `EmailCodeRepository.save(slot, code)`, `use(slot, hash, now): Promise<boolean>` là một lệnh nguyên tử. `confirmUnchanged` so theo `enabledAt`, vì `sealedSecret` giờ có thể là `null`.
2. **`EmailCodeService`**: `isAvailable`, `send(lane)`, `use(code)`. `TwoFactorService` nhận cả hai loại mã.
3. **API và đăng nhập.**
4. **Web:** `CodeField` có nút gửi mã, màn hình bật bằng email.
5. Chrome thật, review độc lập, tài liệu.
