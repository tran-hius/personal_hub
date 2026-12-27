import { readFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Kiểm tra website sau khi đăng lên mạng: `pnpm check:online`.
 * Chỉ đọc các trang công khai, không đăng nhập và không cần khóa nào. Địa chỉ lấy từ `render.yaml`.
 */
const ROOT = path.resolve(import.meta.dirname, '..');
/** Máy chủ miễn phí có thể đang ngủ, cần khoảng một phút để thức. */
const TIMEOUT_MS = 120_000;

async function readOrigins() {
  const text = await readFile(path.join(ROOT, 'render.yaml'), 'utf8');
  const originOf = (key) => {
    const [, value] = new RegExp(`key: ${key}\\s+value: (\\S+)`).exec(text) ?? [];
    if (!value) throw new Error(`Không thấy ${key} trong render.yaml`);
    return new URL(value).origin;
  };
  return { web: originOf('SITE_ORIGIN'), api: originOf('SNAPSHOT_URL') };
}

const open = (url, options = {}) =>
  fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS), ...options });

function expect(isRight, problem) {
  if (!isRight) throw new Error(problem);
}

async function expectHealthy(url) {
  const response = await open(url);
  const body = await response.text();
  expect(response.status === 200, `mã trả về là ${response.status}`);
  expect(body.includes('"database":"up"'), 'chưa kết nối được database, xem lại MONGODB_URI');
}

async function expectPage(url, status = 200) {
  const response = await open(url);
  expect(response.status === status, `mã trả về là ${response.status}, cần ${status}`);
  return response;
}

/** Mỗi mục là một điều người dùng thấy được, kèm cách kiểm tra. */
const checksFor = ({ web, api }) => [
  ['API chạy và nối được database', () => expectHealthy(`${api}/api/health`)],
  ['Website chuyển /api tới API', () => expectHealthy(`${web}/api/health`)],
  [
    'Trang chủ có chính sách bảo mật',
    async () => {
      const policy = (await expectPage(`${web}/`)).headers.get('content-security-policy') ?? '';
      expect(policy.includes("script-src 'self'"), 'thiếu header Content-Security-Policy');
      expect(policy.includes(api), `Content-Security-Policy chưa có địa chỉ ${api}`);
    },
  ],
  ['Danh sách bài mở được', () => expectPage(`${web}/posts`)],
  ['Trang quản trị mở được', () => expectPage(`${web}/admin/articles`)],
  ['Bài không có thật trả về mã 404', () => expectPage(`${web}/posts/khong-co-bai-nay`, 404)],
  [
    'Bản đồ trang dùng đúng địa chỉ',
    async () => {
      const text = await (await expectPage(`${web}/sitemap.xml`)).text();
      expect(text.includes(`<loc>${web}/`), 'địa chỉ trong sitemap.xml khác địa chỉ website');
    },
  ],
  [
    'Người lạ không gọi được API quản trị',
    async () => {
      await expectPage(`${api}/api/admin/articles`, 401);
    },
  ],
  [
    'Trợ lý viết bài gọi thẳng được API',
    async () => {
      const headers = { Origin: web, 'Access-Control-Request-Method': 'POST' };
      const url = `${api}/api/admin/assistant/messages`;
      const response = await open(url, { method: 'OPTIONS', headers });
      const allowed = response.headers.get('access-control-allow-origin');
      expect(allowed === web, 'API chưa cho phép website này, xem lại WEB_ORIGIN');
    },
  ],
];

const reasonOf = (error) =>
  error.name === 'TimeoutError' ? 'quá 2 phút không trả lời' : (error.cause?.code ?? error.message);

const origins = await readOrigins();
console.log(`Website: ${origins.web}\nAPI:     ${origins.api}\n`);
let failures = 0;
for (const [name, run] of checksFor(origins)) {
  try {
    await run();
    console.log(`ĐẠT  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`LỖI  ${name}: ${reasonOf(error)}`);
  }
}
console.log(failures === 0 ? '\nMọi thứ đều đạt.' : `\nCó ${failures} mục lỗi.`);
process.exitCode = failures === 0 ? 0 : 1;
