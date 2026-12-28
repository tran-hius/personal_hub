# OPERATIONS: Đưa lên mạng và vận hành

- Phiên bản: 1.1, ngày 27/12/2026
- Mọi bước ở đây **chưa chạy trên mạng thật**. Bốn tài khoản bên dưới do bạn tự tạo, khóa bí mật bạn tự điền.

## 1. Thử bản đóng gói trên máy

Làm bước này trước, vì nó chạy đúng thứ sẽ lên mạng. Tắt `pnpm dev` rồi mở PowerShell tại `D:\personal-hub`:

```powershell
pnpm check
pnpm test:db
pnpm packaged:up
pnpm preview
```

Mở <http://localhost:5173>. Đây là website đã tạo sẵn, có chính sách bảo mật như trên mạng. Bài đăng thêm chưa hiện ngay, phải dừng `pnpm preview` rồi chạy lại. Xong thì chạy `pnpm packaged:down`.

## 2. Tạo tài khoản và lấy khóa

| Nơi | Việc cần làm | Lấy về |
|---|---|---|
| [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) | Tạo cụm miễn phí ở Singapore. Tạo một người dùng database chỉ có quyền đọc ghi. Network Access tạm cho phép `0.0.0.0/0` | Địa chỉ kết nối. Thêm `personal_hub` vào sau dấu `/` |
| [Cloudinary](https://cloudinary.com/users/register_free) | Mở trang API Keys. Đã dùng một tài khoản cho bản trên máy thì dùng lại đúng tài khoản đó, nếu không ảnh trong bài cũ sẽ không hợp lệ | Dòng `cloudinary://...` |
| [GitHub](https://github.com/signup) | Tạo repo, xem mục 3 | |
| [Render](https://dashboard.render.com/register) | Đăng nhập bằng GitHub, xem mục 4 | |

`0.0.0.0/0` nghĩa là máy nào cũng gọi tới database được, chỉ còn mật khẩu bảo vệ. Chỉ để vậy tới khi API chạy. Sau đó thay bằng các dải địa chỉ Render hiện ở tab **Outbound** của `hieutran-api` ([nguồn](https://render.com/docs/outbound-ip-addresses)), cùng địa chỉ mạng nhà bạn để chạy sao lưu. Dải của Render dùng chung cho nhiều khách, nên mật khẩu database vẫn phải là mật khẩu ngẫu nhiên do Atlas tạo.

Tạo hai khóa khác nhau cho máy chủ, chạy lệnh này hai lần:

```powershell
node -p "require('node:crypto').randomBytes(48).toString('base64url')"
```

Khóa thứ nhất là `ACCESS_TOKEN_SECRET`, khóa thứ hai là `CLEANUP_KEY`. Chạy thêm một lần nữa để có `BUILD_KEY`. Không dùng lại khóa trong file `.env` trên máy.

## 3. Đưa mã nguồn lên GitHub

Trên GitHub tạo repo mới, chọn **Private**, và không tích thêm README hay file nào. Repo riêng tư vẫn không được chứa khóa, vì sau này có thể mở cho người khác xem.

```powershell
git init --initial-branch=main
git add .
git status
```

Đọc danh sách của `git status`. **Không được có `.env`, `.env.online` hay file sao lưu.** Đúng rồi thì chạy tiếp, thay địa chỉ bằng repo của bạn:

```powershell
git commit -m "HieuTran.in"
git remote add origin https://github.com/TEN-CUA-BAN/personal-hub.git
git push -u origin main
```

### Kiểm tra tự động

Đẩy code lên là GitHub tự chạy file `.github/workflows/ci.yml`: định dạng, lint, kiểu, toàn bộ test, test với MongoDB thật, rồi đóng gói API và chạy thử. Xem ở tab **Actions** của repo, mục **Kiểm tra**.

- **Dấu xanh:** Render tự đưa bản mới lên.
- **Dấu đỏ:** Render không đưa lên, bản đang chạy giữ nguyên. Bấm vào bước màu đỏ để xem lý do.

Đợi lần đầu xanh rồi hãy làm mục 4. Mỗi lần chạy ước khoảng 5 đến 10 phút, trong 2.000 phút miễn phí mỗi tháng của repo riêng tư.

Không cần nginx: Render đã lo HTTPS, nén, phát trang tĩnh và chuyển `/api` tới API. Các quy tắc đó nằm trong `render.yaml`.

## 4. Tạo hai dịch vụ trên Render

File `render.yaml` đã khai báo sẵn. Hai dịch vụ tên `hieutran-api` và `hieutran-web`. Tạo xong thì so địa chỉ thật ở đầu trang của từng dịch vụ với file này. Khác nhau, ví dụ vì tên đã có người dùng, thì sửa cả ba dòng có đuôi `onrender.com` rồi đẩy lên lại.

1. Trên Render chọn **New > Blueprint**, chọn repo. Không thấy repo riêng tư thì bấm liên kết GitHub và cho Render quyền xem đúng repo này.
2. Render hỏi các biến: `ACCESS_TOKEN_SECRET`, `CLEANUP_KEY`, `BUILD_KEY` (hỏi hai lần, cho hai dịch vụ, điền giống hệt nhau), `MONGODB_URI`, `CLOUDINARY_URL`, `DEPLOY_HOOK_URL`, `GEMINI_API_KEY`. Tạm để trống `DEPLOY_HOOK_URL`. `GEMINI_API_KEY` cũng để trống, vì khóa AI nhập ở trang quản trị. Render chỉ hỏi một lần này, sau đó muốn thêm hay sửa thì vào tab **Environment** của dịch vụ.
3. Đợi `hieutran-api` chạy. Mở `https://hieutran-api.onrender.com/api/health`, thấy `"database":"up"` là đúng.
4. Lần tạo đầu tiên của `hieutran-web` thường lỗi vì API chưa chạy. Vào dịch vụ này, bấm **Manual Deploy**.
5. Trong `hieutran-web`, mở **Settings > Deploy Hook**, chép địa chỉ. Dán vào biến `DEPLOY_HOOK_URL` của `hieutran-api`. Từ lúc này, đăng bài thì trang công khai tự cập nhật.

## 5. Tạo tài khoản chủ trang

Máy chủ miễn phí không có chỗ gõ lệnh, nên chạy từ máy bạn. Tạo file `D:\personal-hub\.env.online` có hai dòng:

```text
MONGODB_URI=địa chỉ kết nối của Atlas
BACKUP_DIR=D:\personal-hub-backup
```

```powershell
pnpm account:create:online
```

File này bị chặn khỏi Git. Nó mở được toàn bộ database, nên không gửi cho ai.

### Mang bài đã viết trên máy lên

Database trên mạng lúc đầu trống. Muốn đưa bài, chủ đề và chuỗi bài đang có trên máy lên, chạy hai lệnh, thay tên file bằng tên mà lệnh đầu in ra:

```powershell
pnpm db:backup
pnpm db:restore:online D:\personal-hub-backup\ten-file.jsonl.gz
```

Lệnh thứ hai hiện nơi sắp ghi và bắt gõ lại tên database. Hãy nhìn kỹ rằng đó là địa chỉ Atlas. Xong thì bấm **Restart service** cho `hieutran-api`. Khóa AI và kỹ năng không đi theo, phải nhập lại ở trang **AI writer** trên mạng.

## 6. Khóa tạo trang và địa chỉ người gọi

**`BUILD_KEY`** cho phép nơi tạo trang đọc toàn bộ nội dung trong một lần. Chưa đặt thì ai cũng đọc được, và gọi liên tục sẽ tốn băng thông. Đặt đúng thứ tự này để không lúc nào việc tạo trang bị hỏng:

1. Tạo khóa: `node -p "require('node:crypto').randomBytes(48).toString('base64url')"`.
2. Trên Render, mở **hieutran-web > Environment**, thêm `BUILD_KEY`, lưu.
3. Mở **hieutran-api > Environment**, thêm `BUILD_KEY` **giống hệt**, lưu.
4. Vào trang quản trị bấm tạo lại trang. Thành công là hai khóa đã khớp.

**`CLIENT_IP_HEADER`** là `cf-connecting-ip`, đã ghi trong `render.yaml`. Đừng xóa: thiếu nó thì API đếm theo địa chỉ của máy trung gian, và giới hạn thử mật khẩu bị hở.

**Quay về bản code trước 28/12/2026:** bản cũ hiểu sai thời gian khóa trong `auth_attempts`, nên xóa hết collection đó trên Atlas ngay sau khi quay về. Không mất gì ngoài số lần thử mật khẩu.

**Khóa nhầm chính mình ở máy mới:** đợi hết thời gian báo trên màn hình, hoặc dùng máy từng đăng nhập. Cần gấp thì chạy `pnpm account:reset-password:online`, lệnh này đặt mật khẩu mới và mở khóa luôn.

**Địa chỉ API riêng** (ADR-055), để API đếm riêng từng người. Làm đúng thứ tự, web không bị gián đoạn:

1. Trên Render, mở **hieutran-api > Settings > Custom Domains**, thêm `api.hieutrann.id.vn`. Xem Render có tính tiền không trước khi xác nhận.
2. Ở PA Vietnam, thêm bản ghi `CNAME`, tên `api`, giá trị `hieutran-api.onrender.com`.
3. Đợi Render báo đã có chứng chỉ. Mở `https://api.hieutrann.id.vn/api/health` phải thấy `"database":"up"`.
4. Đổi `hieutran-api.onrender.com` thành `api.hieutrann.id.vn` ở `render.yaml`, đẩy lên. Kiểm tra `SNAPSHOT_URL` của `hieutran-web` trên Render đã đổi theo.
5. Đăng nhập lại một lần, vì cookie cũ thuộc địa chỉ cũ. Trang **Security** phải hiện đúng địa chỉ mạng của bạn. Sẽ có một thông báo máy mới, đó là chính bạn. Đừng đổi lúc đang có người dò mật khẩu, vì máy lạ phải đợi tới một giờ.

**Email báo động và mã đăng nhập** (không bắt buộc): tạo tài khoản ở resend.com bằng đúng email muốn nhận tin, tạo một API key chỉ có quyền gửi. Trên **hieutran-api > Environment**, thêm `RESEND_API_KEY` và `OWNER_EMAIL`, lưu. Vào trang **Security**, bấm **Send test alert**.

**Đăng nhập 2 lớp:** bật ở trang **Security**, chọn **Use an app** hoặc **Use email**. Nút **Use email** chỉ hiện khi đã cài email ở trên. Cất 10 mã dự phòng ở nơi khác điện thoại.

- Mất điện thoại: ở bước hỏi mã, bấm **Use a recovery code**. Vào được rồi thì tắt và bật lại với điện thoại mới.
- Không nhận được email: xem thư mục spam, rồi dùng mã dự phòng. Máy lạ chỉ xin được 5 mã mỗi giờ và 20 mã mỗi ngày.
- Mất cả điện thoại lẫn mã dự phòng: trên máy có dự án và file `.env.online`, chạy `pnpm account:turn-off-two-factor:online`, rồi đăng nhập bằng mật khẩu.
- **Trước khi đổi `ACCESS_TOKEN_SECRET`** trên Render thì tắt 2 lớp, đổi xong bật lại. Quên thì dùng lệnh ở trên.
- Đặt lại mật khẩu bằng lệnh không tắt 2 lớp.

## 7. Lịch dọn thùng rác

Trong repo GitHub, mở **Settings > Secrets and variables > Actions**:

- Tab Variables: thêm `API_URL` là `https://hieutran-api.onrender.com`.
- Tab Secrets: thêm `CLEANUP_KEY`, giống khóa trên Render.

Vào tab **Actions**, chọn **Dọn thùng rác**, bấm **Run workflow** để thử. Repo riêng tư có 2.000 phút chạy miễn phí mỗi tháng ([nguồn](https://docs.github.com/en/billing/concepts/product-billing/github-actions)), lịch này thường chỉ cần khoảng 30 phút.

## 8. Kiểm tra trên link thật

Chạy lệnh này trước. Nó tự kiểm tra chín điều, không cần khóa hay mật khẩu nào:

```powershell
pnpm check:online
```

Đạt hết thì tự tay thử tiếp:

- [ ] Đăng một bài. Trong vài phút trang công khai có bài, trang quản trị báo đã cập nhật
- [ ] Hỏi trợ lý viết bài một câu: các bước hiện dần, không phải đợi xong mới hiện
- [ ] Đang ở `/admin/articles`, bấm tải lại: vẫn ở trang quản trị
- [ ] Bài có công thức, sơ đồ, code, video đều hiện đúng
- [ ] Tải một ảnh lên, đặt làm ảnh bìa, gửi link vào Zalo và Facebook: có tiêu đề và ảnh
- [ ] Ở cửa sổ ẩn danh, nhập sai mật khẩu 5 lần: cửa sổ đó bị chặn 15 phút, cửa sổ thường vẫn đăng nhập được
- [ ] Đưa bài vào thùng rác, khôi phục, rồi xóa hẳn

## 9. Sao lưu và khôi phục

```powershell
pnpm db:backup:online
```

Lệnh lấy mọi bài, lịch sử, chủ đề, chuỗi bài, lượt xem và nhật ký, ghi vào `BACKUP_DIR`, rồi đọc lại để chắc rằng file dùng được. Nên chạy sau mỗi lần viết bài đáng kể. Bản sao lưu **không có** ảnh và tài khoản đăng nhập, nhưng **có bài nháp và lịch sử**, nên đừng để trong thư mục chia sẻ hay thư mục tự đồng bộ.

Khôi phục thì thay toàn bộ nội dung đang có:

1. Trên Render, bấm **Suspend** cho `hieutran-api`, để không ai ghi vào database lúc đang thay.
2. Chạy lệnh dưới, gõ lại tên database khi được hỏi. Lệnh tự sao lưu bản hiện tại trước khi thay.
3. Bấm **Resume** cho `hieutran-api`.

```powershell
pnpm db:restore:online D:\personal-hub-backup\ten-file.jsonl.gz
```

Bài mà bạn đã gỡ, bỏ thùng rác hay xóa hẳn sau lần sao lưu sẽ về nháp, không tự hiện ra. Riêng khi khôi phục vào một database trống thì mọi bài về đúng trạng thái lúc sao lưu, nên hãy xem lại danh sách bài đã đăng. Ảnh đã bị xóa trên Cloudinary thì không lấy lại được.

**Hãy thử khôi phục trên máy trước khi viết bài thật**, bằng `pnpm db:backup` và `pnpm db:restore`. Hai lệnh này dùng file `.env` và MongoDB trong Docker.

## 10. Việc thường gặp

| Tình huống | Cách xử lý |
|---|---|
| Quên mật khẩu | `pnpm account:reset-password:online`. Mọi thiết bị phải đăng nhập lại |
| Trang quản trị mở lâu | Máy chủ miễn phí ngủ sau 15 phút không ai dùng, cần khoảng một phút để thức. Người đọc không bị ảnh hưởng |
| Trang quản trị báo trang công khai không cập nhật được | Xem log của `hieutran-web` trên Render. Bản cũ vẫn chạy. Sửa xong thì bấm "Cập nhật ngay" |
| Lỡ đăng thông tin nhạy cảm | Gỡ bài, rồi đợi trang quản trị báo đã cập nhật. Trước lúc đó bài vẫn đọc được |
| Lộ một khóa | Tạo khóa mới, thay trên Render. Lộ `DEPLOY_HOOK_URL` thì tạo lại trong phần cài đặt của `hieutran-web`. Lộ mật khẩu Atlas thì đổi trong Atlas rồi sửa `MONGODB_URI` ở Render và `.env.online` |
| Mua tên miền | Thêm tên miền vào `hieutran-web`, rồi sửa `WEB_ORIGIN` và `SITE_ORIGIN` trong `render.yaml`. Địa chỉ của API giữ nguyên |
| Database tự tạm dừng | Atlas dừng cụm miễn phí khi 30 ngày không ai kết nối ([nguồn](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/)). Lịch dọn ở mục 7 kết nối mỗi ngày nên tránh được. Bị dừng thì bấm **Resume** trong Atlas |
| Trợ lý báo mất kết nối, trang khác vẫn chạy | Địa chỉ API trong `render.yaml` không khớp. Chạy `pnpm check:online` |

## 11. Trợ lý viết bài

1. Tạo khóa ở một trong hai nơi. Gemini: [Google AI Studio](https://aistudio.google.com/api-keys), miễn phí, có giới hạn lượt. Claude: [Claude Console](https://platform.claude.com/keys/api-keys), trả tiền theo lượng dùng.
2. Vào trang quản trị, mở **AI writer**, chọn dịch vụ, dán khóa rồi bấm **Save key**. Dùng được ngay, không cần khởi động lại.
3. Chọn model ở đó, hoặc ngay dưới ô chat. Danh sách lấy từ chính khóa của bạn.

Claude API không có gói miễn phí và không nằm trong gói Claude Pro. Trước khi dùng, nạp một khoản nhỏ (tối thiểu 5 USD) ở [trang Billing](https://platform.claude.com/spending/billing) và đặt mức chi tiêu tối đa. Mỗi bài viết thường gọi model nhiều lần để tìm tin và đọc nguồn.

- Thanh kéo dưới ô chat chỉnh mức suy nghĩ của model. Mức cao thì kỹ hơn nhưng chậm và tốn hơn. Viết bài thường thì để Medium.
- Khóa được mã hóa bằng một khóa sinh từ `ACCESS_TOKEN_SECRET` rồi mới ghi vào database. Đổi `ACCESS_TOKEN_SECRET` thì phải nhập lại khóa của cả hai dịch vụ.
- Cũng có thể đặt `GEMINI_API_KEY` và `GEMINI_MODEL` trong `.env`. Khóa nhập ở trang quản trị được ưu tiên hơn.
- Ở gói miễn phí, Google được dùng nội dung bạn gửi để cải thiện sản phẩm. Đừng gửi thông tin riêng.
- Model lớn của Gemini như Neon hay Pro thường không có trong gói miễn phí. Trang sẽ báo rõ, lúc đó chọn một model Flash.
- Bị từ chối vì quá tải thì trang tự thử lại ba lần trong khoảng 20 giây trước khi báo.
- Model đang quá tải có khi nhận câu hỏi rồi im luôn. Quá 20 giây trang sẽ nhắc, và quá 90 giây thì tự dừng (180 giây với mức suy nghĩ High trở lên). Lúc đó đổi sang model khác, ví dụ Gemini 3.6 Flash.
- Mỗi bước tìm tin hay đọc trang là một lượt hỏi, nên một bài có thể tốn năm tới mười lượt. Hết lượt trong ngày thì chọn model khác, vì mỗi model đếm riêng. Hết lượt trong phút thì đợi một chút. Báo hết tiền thì nạp thêm, hoặc chuyển sang dịch vụ kia. Báo sai khóa thì nhập lại khóa.
- Nghi khóa bị lộ thì xóa nó ở nơi đã tạo, rồi tạo và nhập khóa khác.
- Khóa và kỹ năng không nằm trong bản sao lưu. Hãy giữ lại file `SKILL.md` và thư mục plugin gốc.
- Thêm plugin: tải về, giải nén, bấm **Add plugin** rồi chọn thư mục của nó. Trình duyệt hỏi có tải các file lên không, nhưng trang chỉ gửi chữ của các file `SKILL.md`. Chọn lại thư mục mới là cập nhật.
- Mỗi kỹ năng đang bật làm mỗi câu hỏi dài thêm một chút. Tắt những cái không dùng để viết bài.
- Hình của hai dịch vụ là hình tự vẽ. Muốn dùng hình chính thức thì đặt file `claude.png` và `gemini.png` (hoặc `.webp`) vào `apps/web/src/features/assistant-settings/service-icons/`. File đó được dùng trước, ở cả trang AI writer lẫn khung chat.
- Chỉ thêm kỹ năng và plugin từ người bạn tin. Kỹ năng không làm trợ lý lưu hay đăng bài được, nhưng có thể làm nó viết sai ý bạn.
