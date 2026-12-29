# DECISIONS: Nhật ký quyết định

- Phiên bản: 1.7, ngày 28/12/2026
- **FINAL:** bạn đã xác nhận. **PROPOSED:** đề xuất, chưa có hiệu lực. Không quyết định nào được chuyển sang FINAL khi bạn chưa trả lời.

## Bảng tổng hợp

50 FINAL.

| ID | Quyết định | Trạng thái |
|---|---|---|
| ADR-001 | Monorepo dùng Turborepo | FINAL |
| ADR-002 | Backend Node.js, TypeScript, OOP | FINAL |
| ADR-003 | Frontend React, Vite, TypeScript | FINAL |
| ADR-004 | MongoDB thay PostgreSQL | FINAL |
| ADR-005 | Ảnh lưu trên Cloudinary | FINAL |
| ADR-006 | Video là link YouTube nằm trong bài | FINAL |
| ADR-007 | Chỉ chủ trang có tài khoản | FINAL |
| ADR-008 | JWT với access token và refresh token | FINAL |
| ADR-009 | Các tầng backend | FINAL |
| ADR-010 | Package manager là pnpm | FINAL |
| ADR-011 | Vị trí và cấu trúc dự án | FINAL |
| ADR-012 | Môi trường MongoDB | FINAL |
| ADR-013 | Plugin Security Guidance | FINAL |
| ADR-014 | REST API với Express | FINAL |
| ADR-015 | Driver MongoDB chính thức | FINAL |
| ADR-016 | Validation bằng Zod | FINAL |
| ADR-017 | Tạo sẵn HTML cho trang công khai | FINAL |
| ADR-018 | Nơi đăng web | FINAL |
| ADR-019 | Markdown là định dạng viết bài | FINAL |
| ADR-020 | Thư viện frontend | FINAL |
| ADR-021 | Công cụ kiểm thử, lint, log | FINAL |
| ADR-022 | Argon2id và jose | FINAL |
| ADR-023 | Cơ cấu agent | FINAL |
| ADR-024 | Mô hình nội dung | FINAL |
| ADR-025 | Sắp xếp | FINAL |
| ADR-026 | Nguồn và trích dẫn | FINAL |
| ADR-027 | Giới hạn 5 lần sai mật khẩu | FINAL |
| ADR-028 | Xóa hẳn từng bài | FINAL |
| ADR-029 | Khôi phục, xóa chủ đề, tìm kiếm | FINAL |
| ADR-030 | Bộ viết và hiển thị Markdown | FINAL |
| ADR-031 | Cơ chế dọn thùng rác | FINAL |
| ADR-032 | Mô hình dữ liệu | FINAL |
| ADR-033 | Thứ tự xử lý Markdown và cách nhúng YouTube | FINAL |
| ADR-034 | Bảo vệ bổ sung cho phiên đăng nhập | FINAL |
| ADR-035 | Thư viện phụ trợ | FINAL |
| ADR-036 | typescript-eslint để lint TypeScript | FINAL |
| ADR-037 | Quy tắc và ngưỡng chất lượng code | FINAL |
| ADR-038 | Hợp đồng API | FINAL |
| ADR-039 | Phong cách giao diện và shadcn | FINAL |
| ADR-040 | Component gốc của shadcn và recharts | FINAL |
| ADR-041 | Giao diện tiếng Anh | FINAL |
| ADR-042 | Hiệu ứng chuyển trang | FINAL |
| ADR-043 | Khu rừng chung sau các trang | FINAL |
| ADR-044 | Trợ lý viết bài dùng Gemini, và không có quyền ghi | FINAL |
| ADR-045 | Khóa AI nhập ở trang quản trị, kỹ năng là bản hướng dẫn | FINAL |
| ADR-046 | Thêm Claude, mỗi dịch vụ giữ khóa và model riêng | FINAL |
| ADR-047 | Plugin chỉ là một gói kỹ năng dạng chữ | FINAL |
| ADR-048 | Prompt Bar và Count Up của React Bits | FINAL |
| ADR-049 | Mức suy nghĩ của model là thiết lập thật | FINAL |
| ADR-050 | Câu hỏi gửi trợ lý gọi thẳng API | PROPOSED |
| ADR-051 | CI bằng GitHub Actions, CD bằng Render, không dùng nginx | FINAL |
| ADR-052 | Menu điện thoại theo Staggered Menu | PROPOSED |
| ADR-053 | Ánh sáng ấm và đom đóm đi theo chuột | PROPOSED |
| ADR-054 | Nhận địa chỉ từ Cloudflare và ba lớp chống dò mật khẩu | PROPOSED |
| ADR-055 | Trang web gọi thẳng API dưới cùng tên miền | PROPOSED |
| ADR-056 | Tự giám sát trong API, báo qua trang quản trị và email | PROPOSED |
| ADR-057 | Đăng nhập 2 lớp bằng mã 6 số, tự viết, mặc định tắt | PROPOSED |
| ADR-058 | Mã đăng nhập qua email là lớp thứ hai, không thay mật khẩu | FINAL, phần kỹ thuật PROPOSED |
| ADR-059 | Ghi chú là một loại bài, ảnh bìa vẽ trong trình duyệt | PROPOSED |
| ADR-060 | Menu `/` và kéo thả tự viết, AI sửa chữ đi đường riêng không có công cụ | PROPOSED |
| ADR-062 | Trời đêm sống ở trang chủ: parallax chuột trên `translate`, sao băng trong canvas sao có sẵn, sương bằng gradient | PROPOSED |
| ADR-061 | Nối bài bằng link Markdown thường, thuật ngữ hiện bằng Popover có sẵn của trình duyệt | PROPOSED |

---

# Phần 1: Đã chốt

### ADR-001: Monorepo dùng Turborepo
- **Context:** web và api cần dùng chung kiểu dữ liệu và quy tắc validation.
- **Available Options:** Turborepo; hai repo riêng.
- **Pros and Cons:** Turborepo giúp dùng chung code và chạy một lệnh cho cả dự án, đổi lại có thêm cấu hình. Hai repo thì đơn giản hơn nhưng phải chép code dùng chung.
- **Final Decision:** Turborepo.
- **Reasoning:** product owner chỉ định trong tài liệu khởi tạo.
- **Approval Status:** FINAL

### ADR-002: Backend Node.js, TypeScript, OOP
- **Context:** cần backend cho trang quản trị.
- **Available Options:** có backend; chỉ dùng file Markdown, không backend.
- **Pros and Cons:** có backend thì sửa bài ngay trên web, đổi lại phải lo bảo mật và máy chủ. Dùng file thì đơn giản, đăng miễn phí dễ, nhưng phải sửa file mỗi khi thêm bài.
- **Final Decision:** có backend bằng Node.js, TypeScript.
- **Reasoning:** product owner chọn đăng nhập bằng JWT, đồng nghĩa với việc có trang quản trị.
- **Approval Status:** FINAL

### ADR-003: Frontend React, Vite, TypeScript
- **Context:** cần giao diện cho người xem và chủ trang.
- **Available Options:** React với Vite; framework có sẵn phần hiển thị phía máy chủ như Next.js.
- **Pros and Cons:** React với Vite gọn và tách rõ khỏi backend, nhưng link chia sẻ không tự hiện đúng tiêu đề, ảnh. Next.js xử lý sẵn việc đó nhưng trùng vai trò với backend riêng.
- **Final Decision:** React, Vite.
- **Reasoning:** product owner chỉ định. Phần còn thiếu được xử lý ở ADR-017.
- **Approval Status:** FINAL

### ADR-004: MongoDB thay PostgreSQL
- **Context:** tài liệu khởi tạo ghi PostgreSQL, sau đó product owner đổi sang MongoDB bản miễn phí.
- **Available Options:** PostgreSQL; MongoDB.
- **Pros and Cons:** PostgreSQL mạnh về quan hệ và ràng buộc dữ liệu. MongoDB linh hoạt khi mỗi loại nội dung có trường khác nhau, nhưng code phải tự giữ dữ liệu nhất quán.
- **Final Decision:** MongoDB.
- **Reasoning:** dữ liệu ít quan hệ, và có gói miễn phí 512 MB.
- **Approval Status:** FINAL. Bạn xác nhận lại lần hai khi đổi PostgreSQL trong đặc tả thành MongoDB.

### ADR-005: Ảnh lưu trên Cloudinary
- **Context:** cần nơi lưu ảnh ngoài database.
- **Available Options:** Cloudinary; lưu trên máy chủ backend.
- **Pros and Cons:** Cloudinary có sẵn việc thu nhỏ và phân phối ảnh, nhưng phụ thuộc hạn mức. File trên máy chủ miễn phí có thể mất khi máy chủ khởi động lại.
- **Final Decision:** Cloudinary gói miễn phí.
- **Reasoning:** product owner chỉ định. Hạn mức đủ cho ảnh.
- **Approval Status:** FINAL

### ADR-006: Video là link YouTube nằm trong bài
- **Context:** video tốn dung lượng và băng thông. Bản 0.1 có trang video riêng.
- **Available Options:** video trong bài; thêm trang video riêng.
- **Pros and Cons:** video trong bài thì có ngữ cảnh và ít màn hình phải quản lý, nhưng không có nơi xem mọi video một chỗ.
- **Final Decision:** chỉ lưu link YouTube, video chỉ nằm trong bài.
- **Reasoning:** bạn đồng ý theo đề xuất câu 1 của báo cáo khảo sát.
- **Approval Status:** FINAL, 27/12/2026. Thay phần trang video riêng của bản 0.1

### ADR-007: Chỉ chủ trang có tài khoản
- **Context:** cần xác định ai được đăng nhập.
- **Available Options:** chỉ chủ trang; cả người xem.
- **Pros and Cons:** một tài khoản thì đơn giản và an toàn hơn, nhưng không có bình luận. Mở cho người xem thì phải thêm phân quyền, chống spam và bảo vệ dữ liệu cá nhân.
- **Final Decision:** chỉ chủ trang.
- **Reasoning:** ai cũng xem được mà không cần đăng nhập.
- **Approval Status:** FINAL

### ADR-008: JWT với access token và refresh token
- **Context:** cần giữ phiên đăng nhập của chủ trang.
- **Available Options:** access token kèm refresh token; phiên lưu ở máy chủ.
- **Pros and Cons:** hai token thì access token bị lộ cũng chỉ dùng được trong thời gian ngắn, nhưng luồng gia hạn phức tạp hơn. Phiên ở máy chủ đơn giản hơn nhưng mỗi request phải tra database.
- **Final Decision:** access token 15 phút giữ trong bộ nhớ trang. Refresh token 7 ngày trong cookie `httpOnly`, lưu dạng băm trong database, đổi mới sau mỗi lần dùng, hủy khi đăng xuất.
- **Reasoning:** product owner chỉ định cơ chế và duyệt các thông số.
- **Approval Status:** FINAL

### ADR-009: Các tầng backend
- **Context:** cần tách trách nhiệm rõ ràng.
- **Available Options:** cấu trúc product owner đưa ra; cấu trúc đó thêm `routes/`.
- **Pros and Cons:** thêm `routes/` thì có thêm một thư mục, nhưng controller không phải khai báo đường dẫn.
- **Final Decision:** config, types, interfaces, utils, middlewares, validates, entities, controllers, services, repositories và routes.
- **Reasoning:** mỗi tầng một trách nhiệm.
- **Approval Status:** FINAL

### ADR-010: Package manager là pnpm
- **Context:** monorepo cần quản lý gói dùng chung.
- **Available Options:** pnpm; npm.
- **Pros and Cons:** pnpm tiết kiệm ổ đĩa và chặt chẽ hơn với gói chưa khai báo, nhưng có thể phải cài thêm. npm có sẵn cùng Node.js nhưng lỏng hơn.
- **Final Decision:** pnpm.
- **Reasoning:** hợp với monorepo, và máy đã có dấu vết từng dùng.
- **Approval Status:** FINAL

### ADR-011: Vị trí và cấu trúc dự án
- **Context:** cần nơi đặt dự án trên ổ D.
- **Available Options:** thư mục mới; đặt trong một dự án có sẵn.
- **Pros and Cons:** thư mục mới tách biệt, không ảnh hưởng dự án khác.
- **Final Decision:** `D:\personal-hub`, gồm `apps/web`, `apps/api`, `packages/shared`, `packages/config`, `docs`.
- **Reasoning:** tên không trùng thư mục nào đang có trên ổ D.
- **Approval Status:** FINAL

### ADR-012: Môi trường MongoDB
- **Context:** dữ liệu thử không nên lẫn với dữ liệu thật.
- **Available Options:** Docker khi phát triển và Atlas khi đăng; dùng Atlas cho cả hai.
- **Pros and Cons:** tách riêng thì an toàn và làm việc được khi mất mạng, nhưng phải bật Docker. Dùng chung thì ít bước hơn nhưng dễ sửa nhầm dữ liệu thật.
- **Final Decision:** tách riêng.
- **Reasoning:** bảo vệ dữ liệu thật.
- **Approval Status:** FINAL

### ADR-013: Plugin Security Guidance
- **Context:** cần kiểm tra bảo mật trong lúc viết code.
- **Available Options:** Security Guidance của Anthropic; plugin bảo mật của cộng đồng; không cài.
- **Pros and Cons:** plugin này cảnh báo ngay khi sửa code, đổi lại nó tự chạy sau mỗi lần sửa.
- **Final Decision:** cài khi bắt đầu viết code, không cài trước.
- **Reasoning:** nguồn từ Anthropic, và chỉ có ích khi đã có code.
- **Approval Status:** FINAL

### ADR-014: REST API với Express
- **Context:** backend cần một framework HTTP.
- **Available Options:** Express; Fastify; NestJS.
- **Pros and Cons:**
  - Express: nhiều tài liệu, không ép cấu trúc; ít tính năng có sẵn.
  - Fastify: nhanh, có validation sẵn; phải làm quen cách viết plugin.
  - NestJS: nhiều thứ có sẵn; áp đặt cấu trúc module, chồng lên các tầng đã chốt.
- **Final Decision:** Express, REST.
- **Reasoning:** bạn chọn. Giữ nguyên được các tầng của bạn.
- **Approval Status:** FINAL, 27/12/2026

### ADR-015: Driver MongoDB chính thức
- **Context:** `repositories/` cần cách truy vấn MongoDB.
- **Available Options:** driver `mongodb`; Mongoose.
- **Pros and Cons:**
  - Driver: entity là lớp TypeScript thuần; phải tự viết phần chuyển đổi dữ liệu.
  - Mongoose: phổ biến; schema trùng một phần với `entities/` và `validates/`.
- **Final Decision:** driver chính thức.
- **Reasoning:** bạn chọn.
- **Approval Status:** FINAL, 27/12/2026

### ADR-016: Validation bằng Zod
- **Context:** dữ liệu cần được kiểm tra ở cả web và backend.
- **Available Options:** Zod; Joi; class-validator.
- **Pros and Cons:** Zod dùng chung được hai phía và tự sinh kiểu TypeScript. Joi phải viết kiểu riêng. class-validator hợp OOP nhưng cần decorator.
- **Final Decision:** Zod.
- **Reasoning:** bạn chọn.
- **Approval Status:** FINAL, 27/12/2026

### ADR-017: Tạo sẵn HTML cho trang công khai
- **Context:** link chia sẻ phải hiện đúng tiêu đề và ảnh (NFR-03). Máy chủ miễn phí của Render ngủ sau 15 phút không có khách và cần khoảng một phút để chạy lại ([nguồn](https://render.com/articles/do-render-apps-sleep-or-have-cold-starts)).
- **Available Options:** A: trang gọi API mỗi lần xem. B: backend trả HTML. C: tạo sẵn HTML khi nội dung đổi.
- **Pros and Cons:**
  - A: đơn giản nhất; không đạt NFR-03, người đọc phải chờ.
  - B: đạt NFR-03; cả trang chờ máy chủ thức dậy.
  - C: mở nhanh, máy chủ ngủ vẫn đọc được; thay đổi hiện chậm hơn, và bài vừa gỡ còn hiện cho tới khi tạo lại xong.
- **Final Decision:** C, dùng chế độ tạo sẵn trang của React Router để không thêm thư viện khác.
- **Reasoning:** chỉ chủ trang phải chờ máy chủ. T-01 đã chạy thử trên máy: đạt cả chín điểm, với điều kiện có script build kiểm tra dữ liệu và chuyển script trong HTML ra file. Xem [báo cáo](reports/T-01-REPORT.md).
- **Approval Status:** FINAL, 27/12/2026, bạn duyệt theo đề xuất sau khi có kết quả T-01

### ADR-018: Nơi đăng web
- **Context:** cần chỗ chạy miễn phí. Web và API phải chung tên miền để cookie đăng nhập hoạt động.
- **Available Options:** A: Render cho cả trang tĩnh và API. B: Netlify cho trang tĩnh, Render cho API. C: thuê máy chủ riêng.
- **Pros and Cons:**
  - A: quản lý một nơi, trang tĩnh không ngủ, chuyển tiếp được `/api` tới địa chỉ khác ([nguồn](https://render.com/docs/redirects-rewrites)). Có người dùng báo chuyển tiếp chậm hơn gọi thẳng, cần đo.
  - B: có người dùng báo chuyển tiếp nhanh hơn; phải quản lý hai nơi.
  - C: không ngủ, toàn quyền; tốn phí, trái NFR-08.
- **Final Decision:** A, chuyển sang B nếu T-01 cho thấy quá chậm.
- **Reasoning:** ít nơi phải quản lý. Gói miễn phí có 500 phút build mỗi tháng ([nguồn](https://render.com/hosting/static-sites)), nên phải gộp các lần tạo lại trang. Băng thông miễn phí được các trang của Render ghi khác nhau (5 GB và 100 GB), cần xem số thật trong tài khoản. T-01 không thấy điểm nào loại Render, nhưng mã 404, tốc độ chuyển tiếp và địa chỉ mạng chỉ kiểm chứng được trên Render thật, cần bạn có tài khoản.
- **Approval Status:** FINAL, 27/12/2026, bạn duyệt theo đề xuất sau khi có kết quả T-01

### ADR-019: Markdown là định dạng viết bài
- **Context:** cần cách viết bài có code, bảng, trích dẫn.
- **Available Options:** Markdown; trình soạn thảo trực quan.
- **Pros and Cons:** Markdown gọn, dễ mang đi nơi khác, phải nhớ ký hiệu. Soạn trực quan dễ dùng ngay, nhưng nội dung gắn với thư viện.
- **Final Decision:** Markdown, lưu nguyên văn trong database.
- **Reasoning:** bạn chỉ định trong đặc tả.
- **Approval Status:** FINAL, 27/12/2026

### ADR-020: Thư viện frontend
- **Context:** cần chuyển trang, lấy dữ liệu, viết giao diện.
- **Available Options:** React Router với `fetch` hoặc TanStack Query; CSS Modules hoặc Tailwind CSS.
- **Pros and Cons:** TanStack Query có sẵn bộ nhớ đệm và tự tải lại, thêm một thứ phải học. Tailwind viết nhanh, mã JSX dài hơn.
- **Final Decision:** React Router, TanStack Query, Tailwind CSS.
- **Reasoning:** bạn chọn.
- **Approval Status:** FINAL, 27/12/2026

### ADR-021: Công cụ kiểm thử, lint, log
- **Context:** NFR-10 và chiến lược kiểm thử cần công cụ.
- **Available Options:** Vitest hoặc Jest; Playwright hoặc Cypress; ESLint với Prettier hoặc Biome; Pino hoặc `console`.
- **Pros and Cons:**
  - Vitest: dùng chung cấu hình với Vite.
  - Supertest: gọi thử API Express. Testing Library: thử component React.
  - Playwright: chạy thử cả luồng trên trình duyệt thật.
  - ESLint: có plugin kiểm tra phụ thuộc giữa các tầng.
  - Pino: log có cấu trúc và có sẵn tính năng che trường nhạy cảm.
- **Final Decision:** Vitest, Supertest, Testing Library, Playwright, ESLint, Prettier, Pino.
- **Reasoning:** mỗi công cụ phục vụ một yêu cầu test trong đặc tả. Hầu hết chỉ dùng khi phát triển, riêng Pino chạy cùng backend.
- **Approval Status:** FINAL, 27/12/2026, bạn duyệt theo đề xuất

### ADR-022: Argon2id và jose
- **Context:** cần băm mật khẩu và ký JWT.
- **Available Options:** Argon2id hoặc scrypt; `jose` hoặc `jsonwebtoken`.
- **Pros and Cons:** OWASP xếp Argon2id đầu tiên. Mức tối thiểu của Argon2id cần 19 MiB RAM mỗi lần, còn scrypt cần 128 MiB, đáng kể với máy chủ miễn phí 512 MB.
- **Final Decision:** Argon2id và `jose`. Máy bạn có Node.js 24.12 nên dùng Argon2 có sẵn, không cần gói `argon2`.
- **Reasoning:** bạn chọn.
- **Approval Status:** FINAL, 27/12/2026

### ADR-023: Cơ cấu agent
- **Context:** dự án nhỏ, một người dùng, nhưng có nhiều phần làm song song được.
- **Available Options:** đủ tám agent; ba sub-agent, mỗi agent một nhiệm vụ.
- **Pros and Cons:** tám agent chuyên sâu nhưng tốn công điều phối. Ba agent dễ theo dõi, đổi lại phải chia việc để không sửa trùng file.
- **Final Decision:** tối đa ba sub-agent cùng lúc, mỗi agent đúng một nhiệm vụ và một thư mục riêng. Mình điều phối, kiểm tra kết quả và giữ tài liệu. Người kiểm tra một phần không phải là agent đã viết phần đó. T-12 và T-35 có một agent chuyên bảo mật.
- **Reasoning:** bạn yêu cầu ba sub-agent, mỗi agent một nhiệm vụ.
- **Approval Status:** FINAL, 27/12/2026

### ADR-024: Mô hình nội dung
- **Context:** đặc tả mới chỉ nói về bài viết, còn yêu cầu ban đầu có dự án và giới thiệu.
- **Available Options:** dự án là loại bài viết; dự án là đối tượng riêng.
- **Pros and Cons:** dùng chung thì ít code và ít màn hình. Tách riêng thì có trường riêng, nhưng phải làm hai bộ quản lý.
- **Final Decision:** dự án là một loại bài có sẵn dàn ý. Giữ trang giới thiệu.
- **Reasoning:** bạn đồng ý theo đề xuất câu 1.
- **Approval Status:** FINAL, 27/12/2026

### ADR-025: Sắp xếp
- **Context:** bài mới tự lên đầu, và bạn muốn tùy chỉnh được.
- **Available Options:** ghim kèm kiểu mặc định; kéo thả từng bài.
- **Pros and Cons:** ghim đơn giản và không mâu thuẫn với bài mới lên đầu. Kéo thả tự do hơn nhưng mỗi bài mới lại phải chọn chỗ.
- **Final Decision:** mới nhất lên đầu, ghim được bài, chọn được kiểu mặc định. Kéo thả để sau.
- **Reasoning:** bạn đồng ý theo đề xuất câu 2. Các kiểu cụ thể ở FR-13.
- **Approval Status:** FINAL, 27/12/2026

### ADR-026: Nguồn và trích dẫn
- **Context:** cần trích dẫn truy được về nguồn gốc.
- **Available Options:** danh sách nguồn riêng từng bài; thư viện nguồn dùng chung.
- **Pros and Cons:** riêng từng bài thì dễ viết và dễ xóa. Dùng chung thì đỡ nhập lại, nhưng sửa một nguồn ảnh hưởng nhiều bài.
- **Final Decision:** mỗi bài có danh sách riêng, trích dẫn bằng `[@ten-nguon]`, không tải file lên.
- **Reasoning:** bạn đồng ý theo đề xuất câu 3.
- **Approval Status:** FINAL, 27/12/2026

### ADR-027: Giới hạn 5 lần sai mật khẩu
- **Context:** đặc tả để ngỏ phạm vi của giới hạn này.
- **Available Options:** chỉ đăng nhập; chỉ xóa hẳn; cả hai và đếm riêng.
- **Pros and Cons:** đếm riêng thì sai ở chỗ này không khóa chỗ kia, đổi lại phải giữ hai bộ đếm.
- **Final Decision:** cả hai, đếm riêng, sai 5 lần thì chờ 15 phút. Bị chặn xóa vẫn viết bài bình thường.
- **Reasoning:** bạn đồng ý theo đề xuất câu 4. Cách đếm khi đăng nhập ở OQ-05.
- **Approval Status:** FINAL, 27/12/2026

### ADR-028: Xóa hẳn từng bài
- **Context:** đặc tả yêu cầu hỏi trước khi quyết định xóa hàng loạt.
- **Available Options:** từng bài; nhiều bài.
- **Pros and Cons:** từng bài thì khó nhầm. Nhiều bài thì nhanh, nhưng một lần nhầm mất nhiều bài.
- **Final Decision:** bản đầu chỉ xóa hẳn từng bài.
- **Reasoning:** bạn đồng ý theo đề xuất câu 5. Bài quá 48 giờ vẫn tự dọn.
- **Approval Status:** FINAL, 27/12/2026

### ADR-029: Khôi phục, xóa chủ đề, tìm kiếm
- **Context:** ba điểm nhỏ trong báo cáo khảo sát.
- **Available Options:** khôi phục về nháp hoặc về trạng thái cũ; xóa chủ đề kèm bài hoặc giữ bài; có tìm kiếm ngay hoặc để sau.
- **Pros and Cons:** về nháp thì phải đăng lại, nhưng không có bài tự hiện ra ngoài ý muốn. Giữ bài khi xóa chủ đề thì không mất nội dung. Để tìm kiếm sau thì bản đầu gọn hơn.
- **Final Decision:** khôi phục về nháp; xóa chủ đề không xóa bài; bản đầu chỉ lọc theo chủ đề.
- **Reasoning:** bạn đồng ý theo đề xuất.
- **Approval Status:** FINAL, 27/12/2026

### ADR-030: Bộ viết và hiển thị Markdown
- **Context:** cần trình soạn bài, bộ hiển thị, tô màu code, công thức và sơ đồ.
- **Available Options:** CodeMirror 6, Monaco, MDXEditor hoặc ô nhập thường cho phần viết; bộ react-markdown cho phần hiển thị.
- **Pros and Cons:**
  - CodeMirror 6: nhẹ, có phím tắt; cần cấu hình.
  - react-markdown: không chạy HTML thô theo mặc định.
  - KaTeX và Mermaid: viết được công thức và sơ đồ; Mermaid nặng, từng có lỗ hổng bảo mật nên phải cập nhật đều.
- **Final Decision:** CodeMirror 6, react-markdown, remark-gfm, rehype-highlight, KaTeX, Mermaid, cùng remark-math, rehype-katex và rehype-sanitize.
- **Reasoning:** bạn chỉ định bộ chính và duyệt ba gói đi kèm.
- **Approval Status:** FINAL, 27/12/2026

### ADR-031: Cơ chế dọn thùng rác
- **Context:** bài quá 48 giờ phải tự mất hẳn, có nhật ký, dù máy chủ miễn phí hay ngủ.
- **Available Options:** A: TTL của MongoDB. B: hẹn giờ trong backend. C: điều kiện trong truy vấn, kèm dọn lúc khởi động, mỗi giờ và theo lịch bên ngoài.
- **Pros and Cons:**
  - A: chạy cả khi backend ngủ; không ghi được nhật ký, không xóa được ảnh.
  - B: đơn giản; lỡ giờ khi máy chủ ngủ.
  - C: luôn đúng về quyền khôi phục; dữ liệu thật có thể bị xóa muộn hơn 48 giờ một chút.
- **Final Decision:** C.
- **Reasoning:** đạt đủ yêu cầu về nhật ký và không phụ thuộc vào một chiếc đồng hồ nào.
- **Approval Status:** FINAL, 27/12/2026, bạn duyệt theo đề xuất

### ADR-032: Mô hình dữ liệu
- **Context:** xem [DATABASE_DESIGN](DATABASE_DESIGN.md).
- **Available Options:** nguồn nằm trong bài hoặc collection riêng; thùng rác là trạng thái hoặc collection riêng.
- **Pros and Cons:** nằm trong bài thì đọc nhanh, xóa gọn. Thùng rác là trạng thái thì khôi phục đơn giản, đổi lại mọi truy vấn phải lọc.
- **Final Decision:** Chín collection như tài liệu, ảnh được theo dõi theo nơi đang dùng.
- **Reasoning:** khớp với ADR-024 đến ADR-029, ít transaction nhất.
- **Approval Status:** FINAL, 27/12/2026, bạn duyệt theo đề xuất

### ADR-033: Thứ tự xử lý Markdown và cách nhúng YouTube
- **Context:** bài có thể chứa đoạn chép từ nơi khác nên phải coi là không đáng tin.
- **Available Options:** lọc trước hoặc sau KaTeX; link YouTube đứng riêng dòng hoặc cú pháp riêng.
- **Pros and Cons:** lọc trước thì KaTeX hiển thị đúng và nội dung người viết vẫn bị lọc. Link đứng riêng dòng thì không phải nhớ cú pháp, và vẫn là link khi mang bài đi nơi khác.
- **Final Decision:** Như mục 7.4 của ARCHITECTURE.
- **Reasoning:** theo hướng dẫn của rehype-katex ([nguồn](https://www.npmjs.com/package/rehype-katex)).
- **Approval Status:** FINAL, 27/12/2026, bạn duyệt theo đề xuất

### ADR-034: Bảo vệ bổ sung cho phiên đăng nhập
- **Context:** ADR-008 đã chốt cơ chế token, còn thiếu chi tiết chống CSRF, chống dùng lại token, cách đếm số lần sai và giới hạn số lần gọi API.
- **Available Options:** đếm lần đăng nhập sai theo địa chỉ mạng hoặc theo tài khoản; hủy một phiên hoặc cả chuỗi khi thấy token cũ.
- **Pros and Cons:** đếm theo địa chỉ mạng thì người lạ không khóa được bạn, nhưng kẻ có nhiều địa chỉ thử được nhiều hơn. Hủy cả chuỗi an toàn hơn, đôi khi bạn phải đăng nhập lại.
- **Final Decision:** Như mục 7.2, 7.3 và 7.6 của ARCHITECTURE.
- **Reasoning:** mật khẩu từ 12 ký tự và Argon2id bù cho nhược điểm của cách đếm theo địa chỉ mạng.
- **Approval Status:** FINAL, 27/12/2026, bạn duyệt theo đề xuất

### ADR-035: Thư viện phụ trợ
- **Context:** một số phần nhỏ cần thư viện hoặc phải tự viết.
- **Available Options:** dùng thư viện; tự viết.
- **Pros and Cons:**
  - `unified`, `remark-parse`: đọc Markdown ở backend để kiểm tra trích dẫn. react-markdown vốn đã dùng chúng. Tự viết dễ sai với khối code.
  - `cookie-parser`: đọc cookie refresh token trong Express.
  - `helmet`: đặt header bảo mật cho API. Header của trang HTML đặt ở nơi đăng trang tĩnh.
  - `@codemirror/lang-markdown`: tô màu Markdown trong CodeMirror.
  - `@tailwindcss/vite`: chạy Tailwind trong Vite.
  - `@react-router/dev`: cần cho việc tạo sẵn trang ở ADR-017.
- **Final Decision:** Dùng sáu thư viện trên. Không dùng SDK Cloudinary, thư viện giới hạn số lần, thư viện DI hay dotenv vì tự làm được bằng ít code.
- **Reasoning:** chỉ thêm thư viện khi tự viết dễ sai hoặc nó là phần đi kèm bắt buộc.
- **Approval Status:** FINAL, 27/12/2026, bạn duyệt theo đề xuất

### ADR-036: typescript-eslint để lint TypeScript
- **Context:** ESLint không tự đọc được TypeScript, nên quy tắc giữa các tầng (ADR-021) không chạy được nếu thiếu gói này.
- **Available Options:** `typescript-eslint`; bỏ ESLint, chỉ kiểm tra bằng mắt.
- **Pros and Cons:** gói này là phần đi kèm phổ biến của ESLint, chỉ dùng khi phát triển, không vào website. Đổi lại phải giữ TypeScript ở 6.0.3 vì gói chưa hỗ trợ bản mới hơn. Bỏ ESLint thì import sai tầng không bị chặn.
- **Final Decision:** dùng `typescript-eslint`.
- **Reasoning:** bạn duyệt khi cho triển khai M1.
- **Approval Status:** FINAL, 27/12/2026

### ADR-037: Quy tắc và ngưỡng chất lượng code
- **Context:** bạn yêu cầu tuân thủ SOLID, DRY, KISS, phát hiện class hay component quá rộng, báo cáo file phức tạp bất thường và đề xuất refactor.
- **Available Options:** chỉ review bằng mắt; ngưỡng tự động trong ESLint kèm review; thêm công cụ phân tích riêng như SonarQube.
- **Pros and Cons:** chỉ bằng mắt thì dễ bỏ sót. Ngưỡng tự động bắt được phần đo đếm được, phần còn lại vẫn cần người đọc. Công cụ riêng mạnh hơn, đổi lại phải cài và vận hành thêm.
- **Final Decision:** ngưỡng hai mức trong ESLint có sẵn, không thêm thư viện, kèm danh sách kiểm tra bằng mắt. Chi tiết ở [CODE_RULES](CODE_RULES.md).
- **Reasoning:** quy tắc do bạn yêu cầu. Các con số ngưỡng là đề xuất của mình, bạn đổi lúc nào cũng được.
- **Approval Status:** FINAL, 27/12/2026

### ADR-038: Hợp đồng API
- **Context:** giao diện làm sau backend, nên hai bên cần thống nhất trước để không phải sửa lại.
- **Available Options:** schema Zod dùng chung; OpenAPI viết tay; không có hợp đồng, web đọc code backend.
- **Pros and Cons:** Zod dùng chung thì một nơi định nghĩa cho cả hai bên, và test bắt được sai lệch. OpenAPI có giao diện tra cứu, nhưng phải viết thêm một bản nữa và dễ lệch với code.
- **Final Decision:** schema Zod dùng chung, theo [API_CONTRACT](API_CONTRACT.md) bản 1.0.
- **Reasoning:** bạn duyệt khi cho triển khai M1. Mục 8 của bản 1.1 bạn duyệt trước M2.
- **Approval Status:** FINAL, 27/12/2026

### ADR-039: Phong cách giao diện và shadcn
- **Context:** giao diện M4 và M5 cần một phong cách chung và bộ thành phần dùng lại.
- **Available Options:** ba hướng đã vẽ ở T-21 (Lề vở, Bảng tra, Bản khắc); kiểu bài báo theo trang bạn gửi. Thành phần: shadcn; tự viết.
- **Pros and Cons:**
  - Kiểu bài báo: dễ đọc, hợp với nội dung chính là chữ; ít điểm nhấn riêng.
  - shadcn: thành phần dùng được bằng bàn phím và trình đọc màn hình, mã nằm trong dự án nên sửa được; cần năm gói đi kèm và phải tự cập nhật mã đã chép.
- **Final Decision:** kiểu bài báo: một cột chữ, tiêu đề Source Serif 4, chữ thân Be Vietnam Pro, kẻ mảnh, xanh chỉ dùng cho link, đỏ chỉ dùng cho xóa và báo lỗi. Thành phần của shadcn, không dùng gói hiệu ứng chuyển động. Phông đặt sẵn trong website, không gọi Google Fonts. Ngày 27/12/2026 bạn đổi riêng trang quản trị sang kiểu dashboard: nền xanh đêm, thanh bên, thẻ, điểm nhấn xanh bạc hà, theo ảnh bạn gửi. Cùng ngày bạn đổi tiếp cả trang công khai sang bộ màu này, không dùng nền trắng nữa. Cùng ngày bạn yêu cầu thêm nền bầu trời sao và hiệu ứng cuộn cho trang công khai, giữ nguyên màu nền. Các hiệu ứng tự viết bằng canvas và CSS, không thêm thư viện, và tự tắt khi máy bật giảm chuyển động. Trang chủ theo cách làm của skill Scroll Craft, xem design/HOME_BRIEF.md.
- **Reasoning:** bạn yêu cầu giao diện đơn giản kiểu bài báo, không màu mè, ưu tiên shadcn, và chọn năm gói cùng hai phông.
- **Approval Status:** FINAL, 27/12/2026

### ADR-040: Component gốc của shadcn và recharts
- **Context:** ADR-039 chọn shadcn, nhưng bản đầu chỉ dùng lõi Radix còn phần vỏ tự viết. Bạn hỏi lại và yêu cầu dùng bản gốc.
- **Available Options:** giữ bản tự viết; dùng mã gốc của shadcn, biểu đồ tự vẽ; dùng mã gốc kèm biểu đồ của shadcn trên recharts.
- **Pros and Cons:** mã gốc thì quen thuộc và dễ cập nhật, đổi lại có phần chưa dùng tới. recharts có sẵn nhiều dạng biểu đồ, đổi lại trang quản trị nặng hơn, trang công khai thì không.
- **Final Decision:** mã gốc của shadcn trong `components/ui/`, chỉ sửa nút bị khóa để bàn phím không mất chỗ. Thêm `recharts` và gói đi kèm `react-is`. Bảng lệnh Ctrl+K vẫn tự viết.
- **Reasoning:** bạn đồng ý ngày 27/12/2026.
- **Approval Status:** FINAL, 27/12/2026

### ADR-041: Giao diện tiếng Anh
- **Context:** bản đầu dùng tiếng Việt, bạn muốn cả website bằng tiếng Anh.
- **Available Options:** dịch thẳng câu chữ trong code; thêm hệ thống đổi ngôn ngữ.
- **Pros and Cons:** dịch thẳng thì gọn và không thêm thư viện, đổi lại chỉ có một ngôn ngữ. Đổi ngôn ngữ thì linh hoạt, nhưng mọi câu phải viết hai lần và bài viết cũng cần hai bản.
- **Final Decision:** chữ trên trang công khai và trang quản trị, thông báo lỗi, ngày tháng, đường dẫn đều là tiếng Anh. Bài viết giữ nguyên ngôn ngữ bạn viết. Slogan và lời giới thiệu có sẵn tự đổi sang tiếng Anh nếu bạn chưa sửa. Tài liệu, chú thích trong code và thông báo ở dòng lệnh vẫn là tiếng Việt. Bỏ nút Tìm bài ở đầu trang, menu chuyển sang bên phải, trang `/search` vẫn còn.
- **Reasoning:** bạn yêu cầu. Website chưa lên mạng nên đổi đường dẫn không làm hỏng link nào.
- **Approval Status:** FINAL, 27/12/2026

### ADR-042: Hiệu ứng chuyển trang
- **Context:** đổi trang bị giật vì nội dung thay ngay lập tức. Bạn yêu cầu chuyển trang êm, trời sao liền mạch, dùng nguyên tắc của Scroll Craft.
- **Available Options:** thư viện Motion; View Transitions của trình duyệt; CSS kèm middleware của React Router.
- **Pros and Cons:**
  - Motion: nhiều tính năng, nhưng thêm một thư viện vào mọi trang công khai.
  - View Transitions: ít code; trình duyệt chụp ảnh trang cũ nên trời sao đứng hình, và chặn bấm trong lúc chuyển.
  - CSS kèm middleware: không thêm thư viện, chạy cả với nút Back và Forward, hủy được giữa chừng; phải tự viết khoảng 90 dòng.
- **Final Decision:** CSS kèm middleware. Dữ liệu của trang mới về đủ rồi trang cũ mới mờ đi, nên mạng chậm không bị màn hình trống. Chỉ đổi phần sau dấu `?` hoặc `#` thì không có hiệu ứng. Máy bật giảm chuyển động thì trang mới chỉ hiện lên nhanh, không dịch chuyển.
- **Reasoning:** bạn yêu cầu không thêm nhiều thư viện hoạt ảnh. Mốc thời gian ở `page-turn.ts` và `page-transition.css`.
- **Approval Status:** FINAL, 27/12/2026

### ADR-043: Khu rừng chung sau các trang
- **Context:** bạn muốn mỗi trang là một địa điểm khác nhau trong cùng một khu rừng đêm.
- **Available Options:** ảnh nền riêng cho từng trang; mỗi cảnh một file SVG; kho hình dùng chung và mỗi trang một bản kê vị trí.
- **Pros and Cons:**
  - Ảnh nền riêng: dễ làm; nặng, khó giữ chung một phong cách.
  - Mỗi cảnh một file: sửa độc lập; hình cây bị chép lại nhiều lần.
  - Kho hình dùng chung: mỗi cây chỉ có một bản, thêm địa điểm mới chỉ cần kê vị trí; phải tự viết phần dựng cảnh.
- **Final Decision:** kho hình dùng chung trong `apps/web/src/features/forest/`, mỗi địa điểm một file trong `places/`. Posts là lối đèn lồng, Projects là xưởng gỗ, Topics là lùm cây, Series là rừng sâu, About là khoảng trống đọc sách. Bài viết ở cùng chỗ với danh sách của nó nhưng cảnh tối đi và không có đom đóm. Trang chủ giữ cảnh cây cổ thụ của riêng nó.
- **Reasoning:** bạn yêu cầu. Cảnh dựng rồi được giữ lại nên chuyển trang không nháy nền, và CSS tự nối chuyển động khi bấm liên tiếp.
- **Approval Status:** FINAL, 27/12/2026

### ADR-044: Trợ lý viết bài dùng Gemini, và không có quyền ghi
- **Context:** bạn muốn một trợ lý nổi trên mọi trang, chỉ tìm hiểu và viết bài, không tự đăng. Bạn hỏi dùng được gói Pro của Claude hoặc Antigravity không, nếu không thì dùng Gemini miễn phí.
- **Available Options:** gói Pro của Claude; gói Google AI Pro qua Antigravity; Gemini API miễn phí; Claude API trả tiền.
- **Pros and Cons:**
  - Gói Pro của Claude: không kèm khóa API; dùng qua Agent SDK thì phải thêm thư viện và đăng nhập Claude trên máy chạy API.
  - Google AI Pro qua Antigravity: Google không cho ứng dụng khác dùng hạn mức này ([nguồn](https://discuss.ai.google.dev/t/can-a-third-party-desktop-app-run-the-official-antigravity-cli-with-the-user-s-own-google-ai-pro-ultra-subscription/190447)).
  - Gemini API miễn phí: không mất tiền, chạy được khi web đã lên mạng; có giới hạn lượt, và Google được dùng nội dung gửi đi.
  - Claude API: trả theo lượng dùng, trái với ràng buộc chỉ dùng dịch vụ miễn phí.
- **Final Decision:** Gemini API miễn phí, gọi thẳng qua REST, không thêm thư viện. Model nằm sau interface `LanguageModel` nên đổi nhà cung cấp chỉ viết lại một file. Trợ lý có đúng sáu công cụ: tìm tin (Hacker News, miễn phí, không cần khóa), đọc trang, xem danh sách bài, đọc bài, đọc kỹ năng, đề xuất bản nháp. Không công cụ nào ghi vào database: lưu và đăng do chủ trang bấm. Cuộc trò chuyện chỉ nằm trong trình duyệt và bị xóa khi đăng xuất.
- **Reasoning:** giới hạn bằng quyền chắc hơn giới hạn bằng lời dặn: trang web lạ có xúi được model thì cũng không có gì để làm hỏng. Gói miễn phí không có tìm kiếm của Google với các model mới, nên dùng Hacker News.
- **Approval Status:** FINAL, 27/12/2026, bạn chọn Gemini miễn phí nếu gói Pro không dùng được

### ADR-045: Khóa AI nhập ở trang quản trị, kỹ năng là bản hướng dẫn
- **Context:** bạn muốn có chỗ nhập khóa, chọn model và quản lý kỹ năng của trợ lý.
- **Available Options:** khóa chỉ nằm trong `.env`; khóa lưu trong database, để nguyên chữ; khóa lưu trong database, có mã hóa.
- **Pros and Cons:**
  - Chỉ trong `.env`: đơn giản nhất; mỗi lần đổi phải sửa file và khởi động lại.
  - Để nguyên chữ: dễ làm; ai có bản sao database là có khóa.
  - Có mã hóa: đổi được ngay trên trang; đổi `ACCESS_TOKEN_SECRET` thì phải nhập lại.
- **Final Decision:** mã hóa bằng AES-256-GCM có sẵn trong Node.js, khóa mã hóa sinh từ `ACCESS_TOKEN_SECRET`. Khóa được thử với Google trước khi lưu, không trả lại cho trình duyệt, không ghi log. `.env` vẫn dùng được khi chưa nhập khóa. Kỹ năng là chữ, nhập được từ file `SKILL.md`; model chỉ thấy tên và mô tả, tự mở cả bài khi cần. Kỹ năng không thêm được công cụ nào.
- **Reasoning:** đặc tả ban đầu của bạn chỉ cho một kỹ năng `news-writing`. Yêu cầu mới cho thêm kỹ năng, nên giới hạn được giữ ở quyền: mọi kỹ năng đều chạy trong đúng sáu công cụ cũ.
- **Approval Status:** FINAL, 27/12/2026, bạn yêu cầu

### ADR-046: Thêm Claude, mỗi dịch vụ giữ khóa và model riêng
- **Context:** ADR-044 chỉ dùng Gemini miễn phí. Bạn hỏi dùng được khóa của Claude không, rồi yêu cầu thêm.
- **Available Options:** thay Gemini bằng Claude; giữ cả hai và cho chọn; dùng SDK của Anthropic; gọi thẳng qua REST.
- **Pros and Cons:**
  - Giữ cả hai: vẫn có đường miễn phí khi hết tiền; phải giữ hai khóa và hai danh sách model.
  - SDK: ít code hơn; thêm một thư viện và chỉ dùng tới hai đường dẫn.
  - REST: không thêm thư viện; phải tự ghép các sự kiện của luồng trả lời.
- **Final Decision:** giữ cả hai, gọi Claude API qua REST. Lưu khóa của dịch vụ nào thì trợ lý chuyển sang dịch vụ đó. Khóa dán nhầm dịch vụ bị chặn trước khi gửi đi thử. Model mặc định của Claude là loại rẻ nhất. Danh sách công cụ và giới hạn quyền ở ADR-044 giữ nguyên.
- **Reasoning:** bạn yêu cầu, và biết Claude API tính tiền theo lượng dùng, không có gói miễn phí và tách riêng với gói Pro ([nguồn](https://platform.claude.com/docs/en/about-claude/pricing)).
- **Approval Status:** FINAL, 27/12/2026

### ADR-047: Plugin chỉ là một gói kỹ năng dạng chữ
- **Context:** bạn muốn xem và quản lý được các kỹ năng và plugin đã thêm. Plugin của Claude có thể kèm chương trình, hook và kết nối ra ngoài.
- **Available Options:** chạy trọn plugin; chỉ lấy các file `SKILL.md`; không hỗ trợ plugin.
- **Pros and Cons:**
  - Chạy trọn: đủ tính năng; cho người lạ chạy chương trình trên máy chủ, trái với ADR-044.
  - Chỉ lấy chữ: an toàn; kỹ năng nào cần chương trình đi kèm thì không làm được phần đó.
  - Không hỗ trợ: đơn giản; phải thêm từng kỹ năng bằng tay.
- **Final Decision:** chỉ lấy chữ của các file `SKILL.md`, đọc ngay trên trình duyệt từ thư mục bạn chọn. Các phần còn lại không rời khỏi máy, và trang nói rõ đã bỏ qua phần nào. Thêm lại plugin cùng tên là cập nhật.
- **Reasoning:** thêm plugin không cho trợ lý quyền nào mới.
- **Approval Status:** FINAL, 27/12/2026

### ADR-048: Prompt Bar và Count Up của React Bits
- **Context:** bạn gửi [Prompt Bar](https://reactbits.dev/micro/prompt-bar) cho khung chat và [Count Up](https://reactbits.dev/text-animations/count-up) cho các chỉ số.
- **Available Options:** cài bản gốc; viết lại theo kiểu đó bằng những gì dự án đã có.
- **Pros and Cons:**
  - Bản gốc: đúng hiệu ứng bạn thích; thêm ba thư viện, một file hơn 900 dòng, và giấy phép MIT kèm Commons Clause.
  - Viết lại: không thêm thư viện; phải tự viết và tự bảo trì.
- **Final Decision:** bản gốc, với `motion` 12.43.0, `@hugeicons/react` 1.1.11 và `@hugeicons/core-free-icons` 4.5.0. Mã nằm trong `components/react-bits/`, kèm giấy phép, và không tính vào ngưỡng chất lượng, giống mã của shadcn. Prompt Bar được chỉnh để nối dữ liệu thật: chữ, model, mức suy nghĩ và thứ gửi kèm do khung chat giữ; `@` là bài của trang, `/` là kỹ năng đang bật; trên điện thoại Enter là xuống dòng.
- **Reasoning:** bạn yêu cầu cài bản gốc. Chỉ chủ trang tải các thư viện này, người đọc thì không. Giấy phép cho dùng trong website, nhưng không cho đem riêng component đi phát lại hay bán.
- **Approval Status:** FINAL, 27/12/2026, bạn chọn cài bản gốc

### ADR-049: Mức suy nghĩ của model là thiết lập thật
- **Context:** thanh kéo của Prompt Bar chỉ có ích khi đổi được cách model làm việc. Bạn hỏi API có cho chỉnh không.
- **Available Options:** chỉ để trang trí; lưu một mức cho mỗi model trong database; gửi kèm từng câu hỏi.
- **Pros and Cons:**
  - Lưu trong database: nhớ được lâu; phải giữ cho khớp mỗi khi đổi model.
  - Gửi kèm từng câu hỏi: không đổi dữ liệu, mỗi cửa sổ một mức; mở cửa sổ mới thì về Medium.
- **Final Decision:** gửi kèm từng câu hỏi. Claude dùng `output_config.effort` ([nguồn](https://platform.claude.com/docs/en/build-with-claude/effort)), các mức lấy từ chính danh sách model của Claude. Gemini dùng `thinkingConfig.thinkingLevel` ([nguồn](https://ai.google.dev/gemini-api/docs/generate-content/thinking)), ba mức, từ Gemini 3 trở đi. Model không cho chỉnh thì không hiện thanh kéo. Mức đã chọn mà model không có thì dùng mức gần nhất ở dưới, và nhãn hiện đúng mức sẽ gửi.
- **Reasoning:** luôn thấy sao thì gửi vậy. Mức cao tốn nhiều tiền và chậm hơn, nên mặc định là Medium.
- **Approval Status:** FINAL, 27/12/2026

### ADR-051: CI bằng GitHub Actions, CD bằng Render, không dùng nginx
- **Context:** bạn yêu cầu chuẩn bị CI/CD và nginx trước khi lên mạng.
- **Available Options:** Render tự đưa lên mỗi lần đẩy code; Render đợi GitHub kiểm tra xong; tự chạy một máy chủ riêng với nginx.
- **Pros and Cons:**
  - Đưa lên ngay: nhanh; code hỏng cũng lên theo.
  - Đợi kiểm tra: chậm thêm vài phút; code hỏng không tới người đọc.
  - Máy chủ riêng với nginx: toàn quyền; tốn tiền và phải tự lo HTTPS, cập nhật, bảo mật.
- **Final Decision:** GitHub Actions chạy `pnpm check`, test với MongoDB thật và đóng gói thử API. Render đặt `checksPass` ([nguồn](https://render.com/docs/deploys)). Không có nginx, vì Render đã làm các việc đó.
- **Reasoning:** ít thứ phải vận hành nhất, và vẫn miễn phí. Hai action của GitHub được ghi theo mã commit, không thêm action của bên khác.
- **Approval Status:** FINAL, 27/12/2026

---

# Phần 2: Chờ bạn chốt

### ADR-050: Câu hỏi gửi trợ lý gọi thẳng API
- **Context:** website và API nằm ở hai địa chỉ trên Render, và mọi lời gọi đi qua đường chuyển tiếp của website. Một dự án khác cho biết đường này giữ câu trả lời dạng luồng tới khi xong mới gửi ([nguồn](https://github.com/17thedevv/Giga/pull/37)), nên người dùng thấy trang đứng im và câu trả lời dài dễ bị ngắt.
- **Available Options:** để nguyên; cho API phục vụ luôn website; riêng câu hỏi gửi trợ lý gọi thẳng API.
- **Pros and Cons:**
  - Để nguyên: không phải sửa; không thấy tiến độ, dễ bị ngắt.
  - API phục vụ luôn website: một địa chỉ; máy chủ miễn phí ngủ thì người đọc phải đợi cả phút.
  - Gọi thẳng một đường: người đọc không bị ảnh hưởng; thêm một địa chỉ phải khớp trong `render.yaml`.
- **Final Decision:** chỉ `POST /api/admin/assistant/messages` gọi thẳng. API trả header cho phép đúng một địa chỉ website, không nhận cookie, vẫn đòi access token. Địa chỉ API lấy từ `SNAPSHOT_URL` lúc tạo trang, nên không thêm biến nào. Không thêm thư viện.
- **Reasoning:** sửa ít nhất và giữ nguyên việc trang công khai không phụ thuộc vào API. Chưa đo được trên Render thật.
- **Approval Status:** PROPOSED, 27/12/2026, đã làm trong code, chờ bạn xác nhận khi thử trên mạng

### ADR-052: Menu điện thoại theo Staggered Menu
- **Context:** trên điện thoại menu là một hàng cuộn ngang. Bạn yêu cầu nút menu, dùng [Staggered Menu](https://reactbits.dev/components/staggered-menu).
- **Available Options:** cài bản gốc kèm GSAP; giữ hiệu ứng của bản gốc nhưng chạy bằng CSS.
- **Pros and Cons:**
  - Bản gốc: đúng từng dòng; thêm một thư viện chưa duyệt, và mọi người đọc phải tải nó.
  - CSS: không thêm thư viện, chạy cả khi trang không có JavaScript; muốn đổi hiệu ứng thì tự sửa.
- **Final Decision:** CSS và `popover` của trình duyệt, thứ tự và thời lượng lấy từ bản gốc. Màu theo bộ màu của web. Nằm ở `components/react-bits/staggered-menu.tsx`.
- **Reasoning:** GSAP chưa được duyệt và trang công khai cần nhẹ. Bạn muốn bản GSAP thì đổi được.
- **Approval Status:** PROPOSED, 28/12/2026, đã làm trong code, chờ bạn xem trên điện thoại

### ADR-053: Ánh sáng ấm và đom đóm đi theo chuột
- **Context:** bạn yêu cầu chuột di tới đâu sáng nhẹ màu vàng ấm tới đó, có đom đóm bay quanh, cho phép dùng thư viện, chưa thêm âm thanh.
- **Available Options:** dùng một thư viện hiệu ứng hạt; tự viết trên vòng vẽ đang có của nền sao.
- **Pros and Cons:**
  - Thư viện hạt: nhiều kiểu có sẵn; người đọc phải tải thêm, và khó cho đom đóm bay có hồn.
  - Tự viết: không tải thêm thư viện; muốn đổi cách bay thì tự sửa.
- **Final Decision:** tự viết, nằm ở `features/firefly-light`. Chín con đom đóm. Trang đọc bài chỉ giữ quầng sáng mờ, không có đom đóm bay qua chữ. Tắt với cảm ứng, với máy bật giảm chuyển động, và ở trang quản trị. Chuột rời trang hoặc vào khung video thì đèn tắt và máy ngừng vẽ.
- **Reasoning:** Phần khó là cách bay, không thư viện nào làm sẵn đúng ý này. Chữ vẫn phải đọc được khi đèn chiếu lên.
- **Approval Status:** PROPOSED, 28/12/2026, đã làm trong code, chờ bạn xem trên máy của bạn

### ADR-054: Nhận địa chỉ từ Cloudflare và ba lớp chống dò mật khẩu
- **Context:** đo trên web thật ngày 28/12: một người gọi 20 lần vào mục chỉ cho 6 lần thì 12 lần lọt, vì API đếm theo địa chỉ của máy trung gian. Giới hạn 5 lần sai mật khẩu hở theo.
- **Available Options:** đo đúng số lớp chuyển tiếp; đọc header của Cloudflare; đếm theo tài khoản; thêm CAPTCHA.
- **Pros and Cons:**
  - Số lớp chuyển tiếp: hai đường vào API có số lớp khác nhau, và Render đổi là sai.
  - Đếm theo tài khoản: người lạ chỉ cần nhập sai là khóa được bạn.
  - CAPTCHA: thêm dịch vụ ngoài và phiền cho chính bạn, trong khi chỉ có một tài khoản.
- **Final Decision:** chỉ tin `CF-Connecting-IP`. Từng địa chỉ lạ 5 lần, khóa lâu dần. Mọi thiết bị lạ cộng lại 30 lần mỗi giờ. Thiết bị từng đăng nhập đúng có bộ đếm riêng. `/snapshot` cần khóa. Không thêm thư viện.
- **Reasoning:** Lớp chung chặn được kẻ đổi địa chỉ liên tục. Thiết bị quen giữ cho bạn không bị vạ lây. Đổi lại, đang bị dò mà bạn dùng máy hoàn toàn mới thì phải đợi tới một giờ.
- **Approval Status:** PROPOSED, 28/12/2026, bạn bảo làm, chờ kiểm tra trên web thật

### ADR-055: Trang web gọi thẳng API dưới cùng tên miền
- **Context:** đo trên web thật ngày 29/12 từ hai mạng khác nhau: mạng thứ nhất gọi tới lúc bị chặn thì mạng thứ hai cũng bị chặn ngay lần đầu. Gọi qua `hieutrann.id.vn/api` thì API chỉ thấy địa chỉ của Render, nên mọi người chung một bộ đếm.
- **Available Options:** giữ nguyên; tin `X-Forwarded-For`; API cấp một mã xác nhận địa chỉ; gọi thẳng `api.hieutrann.id.vn`.
- **Pros and Cons:**
  - Giữ nguyên: không tốn gì, nhưng một người lạ nhập sai 5 lần là khóa mọi máy lạ.
  - `X-Forwarded-For`: ai gọi thẳng API cũng tự ghi được, nên né được giới hạn.
  - Mã xác nhận: không cần tên miền mới, nhưng là cơ chế tự chế, khó kiểm chứng.
  - Địa chỉ riêng: cách làm phổ biến, cookie `SameSite=Strict` vẫn chạy vì cùng tên miền gốc. Phải mở CORS và có thể tốn 0,25 USD mỗi tháng.
- **Final Decision:** gọi thẳng khi địa chỉ API nằm dưới tên miền website, không thì đi qua website như cũ. Địa chỉ lấy từ `SNAPSHOT_URL`, nên code đưa lên trước, đổi địa chỉ sau. API cho kèm cookie đúng một địa chỉ website, so nguyên chuỗi.
- **Reasoning:** không phải đổi code và tên miền cùng lúc, nên không có lúc nào trang quản trị bị hỏng. Đổi địa chỉ thì phải đăng nhập lại một lần, vì cookie cũ thuộc địa chỉ cũ.
- **Approval Status:** PROPOSED, 29/12/2026, đã viết code, chờ bạn thêm tên miền

### ADR-056: Tự giám sát trong API, báo qua trang quản trị và email
- **Context:** bạn yêu cầu web tự đưa ra thông báo khi có bất thường.
- **Available Options:** dịch vụ giám sát bên ngoài; tự đếm trong API; đọc lại log.
- **Pros and Cons:**
  - Dịch vụ ngoài: nhiều biểu đồ, nhưng thêm thư viện, thêm tài khoản, và dữ liệu người đọc ra ngoài.
  - Tự đếm: nhẹ, biết đúng việc của website này. API sập thì không tự báo được, phần đó để UptimeRobot.
  - Đọc log: Render miễn phí chỉ giữ log ngắn ngày.
- **Final Decision:** đếm trong bộ nhớ, đủ ngưỡng mới ghi database. Cùng loại trong một giờ gộp làm một, riêng đăng nhập từ máy mới thì mỗi lần một thông báo. Chỉ gộp vào thông báo chưa đọc, để chuyện mới không bị giấu. Email qua Resend cho mức Critical và High, mỗi loại tối đa 3 email mỗi ngày, riêng máy mới 10 email, để trống khóa thì không gửi. Ghi database hỏng thì giữ lại, phút sau ghi tiếp. Không thêm thư viện.
- **Reasoning:** kẻ tấn công gọi dồn cỡ nào cũng chỉ làm API ghi mỗi phút một lần. Không lưu địa chỉ mạng của ai.
- **Approval Status:** PROPOSED, 29/12/2026, đã viết code. Còn chờ bạn chọn có dùng email qua Resend không

### ADR-057: Đăng nhập 2 lớp bằng mã 6 số, tự viết, mặc định tắt
- **Context:** mật khẩu bị lộ thì mọi giới hạn số lần thử đều vô ích. Đổi mật khẩu lại phải có máy cài dự án.
- **Available Options:** mã 6 số của ứng dụng xác thực; passkey; mã gửi qua email; dùng thư viện hay tự viết.
- **Pros and Cons:**
  - Mã 6 số: miễn phí, chạy cả khi mất mạng. Trang giả mạo vẫn lừa được người dùng gõ mã.
  - Passkey: chống được trang giả mạo, nhưng tự viết rất dễ sai và cần thư viện.
  - Email: phụ thuộc dịch vụ ngoài.
- **Final Decision:** mã 6 số theo RFC 6238 và 10 mã dự phòng. Tự viết phần tính mã bằng `crypto` có sẵn, đối chiếu với mẫu trong RFC. Mã QR vẽ ngay trong trình duyệt, đã giải mã thử bằng OpenCV. Mặc định tắt. Có lệnh tắt cho lúc mất hết. Chi tiết ở [spec](specs/2026-12-29-dang-nhap-2-lop.md).
- **Reasoning:** thuật toán ngắn và có mẫu chuẩn để so, nên không cần thêm thư viện. Khóa bí mật không phải đưa cho dịch vụ vẽ mã QR nào.
- **Approval Status:** PROPOSED, 29/12/2026, bạn bảo làm luôn, chờ bạn dùng thử

### ADR-058: Mã đăng nhập qua email là lớp thứ hai, không thay mật khẩu
- **Context:** bạn muốn đăng nhập 2 lớp mà không phải cài ứng dụng.
- **Available Options:** mã email sau mật khẩu; mã email thay mật khẩu; đăng nhập bằng Google; tin nhắn SMS.
- **Pros and Cons:**
  - Sau mật khẩu: kẻ chiếm được email vẫn cần mật khẩu. Đổi lại phụ thuộc một dịch vụ email.
  - Thay mật khẩu: tiện hơn, nhưng mất email là mất trang quản trị.
  - Google: phải tạo ứng dụng bên Google và phụ thuộc tài khoản Google. Bạn đã bỏ.
  - SMS: tốn tiền, SIM bị chiếm là mất.
- **Final Decision:** mã 6 số sống 10 phút, gửi tới đúng một địa chỉ đặt trên máy chủ. Mã của máy quen và của máy lạ nằm ở hai chỗ, để kẻ biết mật khẩu không làm hỏng được mã của bạn. Máy lạ tối đa 20 mã mỗi ngày, vì cảnh báo bảo mật dùng chung hạn mức email. Chi tiết ở [spec](specs/2026-12-29-ma-qua-email.md).
- **Reasoning:** dùng lại dịch vụ email của phần cảnh báo, nên không thêm thư viện.
- **Approval Status:** FINAL phần chọn email và bỏ Google, 29/12/2026. PROPOSED phần giới hạn và cách lưu.

### ADR-059: Ghi chú là một loại bài, ảnh bìa vẽ trong trình duyệt
- **Context:** cần chỗ cho ý ngắn, và link chia sẻ của mỗi bài cần có ảnh riêng.
- **Available Options:**
  - Ghi chú: một loại bài mới; một collection riêng.
  - Ảnh: vẽ lúc tạo trang; vẽ bằng địa chỉ đặc biệt của Cloudinary; vẽ trong trình duyệt lúc soạn bài.
- **Pros and Cons:**
  - Loại bài mới: dùng lại được lịch sử, thùng rác, tìm kiếm, chủ đề. Đổi lại ghi chú cũng phải có tiêu đề, nên máy chủ tự lấy từ dòng đầu.
  - Collection riêng: gọn hơn, nhưng phải viết lại từng ấy thứ.
  - Vẽ lúc tạo trang: tự động hoàn toàn, nhưng phải thêm thư viện.
  - Cloudinary: không cần thư viện, nhưng phụ thuộc cấu hình tài khoản và khó kiểm tra.
  - Trong trình duyệt: phải bấm một nút, nhưng xem được ảnh trước khi đăng.
- **Final Decision:** ghi chú là loại bài `note`. Ảnh bìa vẽ bằng canvas khi bấm nút, dùng đúng các đường đồi núi của trang chủ. Tự lưu chỉ áp dụng cho bài nháp.
- **Reasoning:** không thêm thư viện, và không có đường nào đưa phần viết dở của bài đã đăng ra công khai.
- **Approval Status:** PROPOSED, 29/12/2026, bạn bảo làm luôn, chờ bạn dùng thử

### ADR-060: Menu `/` và kéo thả tự viết, AI sửa chữ đi đường riêng không có công cụ
- **Context:** đợt 4 cần menu chèn nhanh, nhờ AI sửa đoạn đang chọn, và bảng theo dõi bài.
- **Available Options:**
  - Menu `/`: gói `@codemirror/autocomplete`; tự viết bằng `@codemirror/view` có sẵn.
  - Kéo thả: thêm thư viện; kéo thả có sẵn của trình duyệt cùng một menu.
  - AI: dùng lại khung chat; một API riêng cho việc sửa chữ.
- **Pros and Cons:**
  - Gói autocomplete có sẵn nhiều thứ nhưng phải thêm phụ thuộc. Tự viết thì khoảng 200 dòng, phải tự lo phím tắt và trình đọc màn hình.
  - Kéo thả của trình duyệt không chạy trên điện thoại và bàn phím, nên bắt buộc có thêm menu **Move to**.
  - Khung chat có công cụ đọc web và đọc bài. Đoạn chữ dán từ nơi khác có thể chứa câu ra lệnh cho AI, nên việc sửa chữ không được có công cụ nào.
- **Final Decision:** tự viết menu `/`, kéo thả có sẵn của trình duyệt cùng menu, và API `/assistant/rewrite` không có công cụ. AI không bao giờ tự thay chữ.
- **Reasoning:** không thêm thư viện, và giữ nguyên tắc AI không được tự sửa hay đăng bài.
- **Approval Status:** PROPOSED, 29/12/2026, bạn bảo làm luôn, chờ bạn dùng thử

### ADR-061: Nối bài bằng link Markdown thường, thuật ngữ hiện bằng Popover có sẵn của trình duyệt
- **Context:** đợt 5 cần nối các bài với nhau, giải thích chữ khó, và cho biết đã đọc tới phần nào của chuỗi.
- **Available Options:**
  - Nối bài: lưu cú pháp `[[tên bài]]` rồi dịch lúc hiện; hoặc `[[` chỉ là cách gõ, còn trong bài là link Markdown thường.
  - Thuật ngữ: tự đánh dấu trong từng bài; hoặc máy tìm chữ trong bài lúc tạo trang.
  - Khung giải thích: viết bằng React; hoặc Popover có sẵn của trình duyệt.
  - Đã đọc tới đâu: lưu ở máy chủ; hoặc trong trình duyệt của người đọc.
- **Pros and Cons:**
  - Link thường thì đổi tên bài không tự đổi chữ của link, bù lại bài chép đi đâu cũng đọc được, và link gõ tay cũng được tính là nhắc tới.
  - Máy tự tìm chữ thì có lúc gạch chân chỗ không cần, bù lại viết một lần mà bài cũ cũng có giải thích.
  - Popover chạy cả khi chưa có JavaScript và không thêm mã. Trình duyệt cũ chưa biết đặt khung cạnh chữ thì khung hiện ở đáy màn hình.
- **Final Decision:** link Markdown thường, máy tự tìm chữ, Popover có sẵn, tiến độ nằm trong trình duyệt.
- **Reasoning:** không thêm thư viện, không giữ thông tin của người đọc.
- **Approval Status:** PROPOSED, 29/12/2026, bạn bảo làm nốt, chờ bạn dùng thử

### ADR-062: Trời đêm sống ở trang chủ bằng chính các lớp cảnh có sẵn
- **Context:** bạn muốn cảnh nền trang chủ sâu và sống hơn: parallax theo chuột, sao băng, sương, mà giữ nguyên mọi thứ đang có.
- **Available Options:**
  - Parallax chuột: dịch lớp bằng `transform` (đang giữ parallax cuộn) hay bằng thuộc tính `translate` riêng.
  - Sao băng: hệ canvas mới hay thêm vào canvas sao đang chạy.
  - Sương: ảnh, bộ lọc blur, hay gradient mềm.
- **Pros and Cons:**
  - Dùng `transform` cho chuột thì phải trộn với parallax cuộn ở từng dòng, dễ gãy. Thuộc tính `translate` tách hẳn, hai thứ cộng vào nhau mà không đè.
  - Canvas sao mới tốn thêm một vòng vẽ. Thêm vào canvas sẵn có thì sao băng đi chung vòng vẽ, không tốn thêm.
  - Blur nặng máy; gradient mềm nhẹ hơn và vẫn ra hơi sương.
- **Final Decision:** parallax chuột trên `translate` với độ sâu riêng từng lớp; sao băng trong canvas sao, chỉ ở trang chủ; sương bằng gradient trộn sáng, không blur.
- **Reasoning:** không thêm thư viện, không mở vòng vẽ mới, không đụng tới parallax cuộn và các hiệu ứng cũ.
- **Approval Status:** PROPOSED, 29/12/2026, bạn gửi bản yêu cầu, chờ bạn dùng thử
