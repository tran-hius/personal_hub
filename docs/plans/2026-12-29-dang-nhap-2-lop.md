# Đăng nhập 2 lớp: kế hoạch viết code

> **Cho người viết code:** làm lần lượt từng việc bằng superpowers:executing-plans, viết test trước và xem nó hỏng rồi mới viết code.

**Mục tiêu:** thêm mã 6 số khi đăng nhập, đổi mật khẩu trên web, và nút xử lý trong cảnh báo.

**Cách làm:** phần tính mã là hàm thuần trong `utils`. `TwoFactorService` giữ mọi quy tắc về mã, `AccountSecurityService` lo các việc phải nhập lại mật khẩu. Đăng nhập vẫn là một request, thiếu mã thì API trả lỗi riêng và web gửi lại kèm mã, nên không phải lưu trạng thái dở dang.

**Công nghệ:** Node `crypto`, Express 5, MongoDB, React 19, Zod. Không thêm thư viện.

**Spec:** [specs/2026-12-29-dang-nhap-2-lop.md](../specs/2026-12-29-dang-nhap-2-lop.md)

## Ràng buộc chung

- TypeScript strict. Giao diện tiếng Anh, chú thích và tên test tiếng Việt.
- File tối đa 200 dòng, hàm 40, component 100, độ phức tạp 8, 3 tham số, class 10 thành viên.
- Controller không import middleware hay utils. Utils không import express.
- Khóa bí mật, mã, mật khẩu không có trong log, nhật ký, email.
- Mặc định tắt: chưa bật thì đăng nhập phải y như trước.

## Dễ bị bỏ sót, phải có test

1. Hai request cùng gửi một mã đúng: chỉ một cái vào được.
2. Đúng mật khẩu nhiều lần không được xóa bộ đếm sai mã.
3. Tài khoản tạo từ trước, thiếu trường `twoFactor`: đăng nhập như cũ.
4. Mã dự phòng gõ thường, có hoặc không có gạch nối, dư dấu cách: vẫn nhận.
5. Sai mật khẩu khi đang bật 2 lớp: lỗi giống hệt lúc chưa bật.

## Việc 1: Tính mã
- Tạo `apps/api/src/utils/base32.ts` (`toBase32(bytes)`, `fromBase32(text)`), `utils/totp.ts` (`createSecret(): string`, `codeAt(secret, step): string`, `matchingStep(secret, code, now): number | null`).
- [x] Test `tests/unit/totp.test.ts`: các mẫu SHA-1 của RFC 6238 lấy 6 số cuối; mã của bước trước và bước sau được nhận, cách hai bước thì không; mẫu base32 của RFC 4648.

## Việc 2: Hợp đồng
- Tạo `packages/shared/src/contracts/account.ts`; thêm `code` vào `loginSchema`, hai mã lỗi, ba loại cảnh báo, bốn loại nhật ký.
- [x] Test: mã 6 số có dấu cách, mã dự phòng chữ thường có gạch đều được đưa về một dạng; chuỗi khác bị từ chối; mật khẩu mới dưới 12 ký tự hoặc giống mật khẩu cũ bị từ chối.

## Việc 3: Lưu trữ
- `Admin.twoFactor`, `AdminRepository`: `setTwoFactor(value, updatedAt, transaction)`, `useStep(step): Promise<boolean>`, `useRecoveryHash(hash): Promise<boolean>`. Hai hàm sau là một lệnh nguyên tử.
- [x] Test hợp đồng, chạy với cả bản giả và MongoDB thật: bước nhỏ hơn hoặc bằng bước đã dùng bị từ chối; hai lần dùng cùng lúc chỉ một lần được; mã dự phòng dùng xong là mất; document thiếu trường đọc ra `null`.

## Việc 4: Quy tắc về mã
- Tạo `services/two-factor.service.ts`: `begin()`, `create(secret, code)`, `renewCodes(current)`, `verify(admin, code, limit)`. `PasswordGuard.forCode(device)`.
- [x] Test qua API đăng nhập: AC-47, AC-48, AC-49, năm mục dễ sót ở trên.

## Việc 5: Các việc phải nhập lại mật khẩu
- Tạo `services/account-security.service.ts`, `controllers/account.controller.ts`, `routes/account.routes.ts`. `DeviceSessionService.endOthers(currentId, transaction)` dùng chung.
- [x] Test: AC-50; thiếu token thì 401; phiên đã bị đăng xuất từ xa thì không đổi được gì; sai 5 lần thì khóa mà vẫn viết bài được; cảnh báo và nhật ký đúng; quét log không thấy khóa hay mã.

## Việc 6: Lệnh tắt
- `account:turn-off-two-factor` và bản `:online`, gọi `AccountService.turnOffTwoFactor()`.
- [x] Test: AC-52.

## Việc 7: Web
- `features/account/`: `qr-code.ts` (`qrMatrix(text): boolean[][]`), `two-factor-panel.tsx`, `two-factor-setup.tsx`, `recovery-codes.tsx`, `password-panel.tsx`, `code-field.tsx`. Sửa `features/auth/login-form.tsx`. `features/security/alert-actions.tsx`.
- [x] Test: bước hỏi mã chỉ hiện khi API đòi; sai mã thì ở lại bước đó; mã dự phòng hiện một lần; hai lần nhập mật khẩu mới khác nhau thì không gửi; mỗi loại cảnh báo có đúng nút.
- [x] AC-51: giải mã QR bằng OpenCV, rồi ghim kết quả vào test.

## Việc 8: Kiểm tra cuối
- [x] `pnpm check`, `pnpm quality`, thử trên Chrome thật, một agent khác review, cập nhật tài liệu.
