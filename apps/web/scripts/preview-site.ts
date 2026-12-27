import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import {
  createServer,
  request as sendRequest,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import path from 'node:path';
import { ADMIN_PAGE, ASSETS, siteHeaders } from './site-hosting.ts';

/**
 * Chạy bản đã tạo sẵn trên máy, trả lời giống nơi đăng web: cùng header bảo mật, cùng mã 404,
 * `/api` được chuyển tới API ở cổng 3000. Dùng để thử trước khi đăng, không dùng để chạy thật.
 */
const FOLDER = path.resolve(import.meta.dirname, '../build', process.argv[2] ?? 'site');
/** Cùng cổng với lúc phát triển, vì API chỉ cho phép đăng nhập từ đúng địa chỉ đó. */
const PORT = Number(process.env.PORT ?? 5173);
const API = { host: '127.0.0.1', port: 3000 };
const HEADERS = siteHeaders(`http://${API.host}:${API.port}`);

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

/** Đường dẫn có mã hỏng như `%E0%A4%A` thì giữ nguyên, và sẽ nhận mã 404. */
function decodePath(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

const isFile = async (file: string) =>
  stat(file).then(
    (found) => found.isFile(),
    () => false,
  );

/** File ứng với đường dẫn, không bao giờ ra ngoài thư mục đã tạo. */
async function findFile(pathname: string): Promise<string | null> {
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  const target = path.join(FOLDER, isAdmin ? ADMIN_PAGE : path.normalize(pathname));
  if (!target.startsWith(FOLDER)) return null;
  for (const file of [target, path.join(target, 'index.html')]) if (await isFile(file)) return file;
  return null;
}

function forwardToApi(incoming: IncomingMessage, outgoing: ServerResponse): void {
  const { url, method, headers } = incoming;
  const forwarded = { ...headers, 'x-forwarded-for': incoming.socket.remoteAddress };
  const proxied = sendRequest({ ...API, path: url, method, headers: forwarded }, (answer) => {
    outgoing.writeHead(answer.statusCode ?? 502, answer.headers);
    answer.pipe(outgoing);
  });
  proxied.on('error', () => {
    if (outgoing.headersSent) outgoing.destroy();
    else outgoing.writeHead(502).end('API chưa chạy');
  });
  // Trình duyệt bấm dừng thì API cũng phải biết, để trợ lý thôi viết.
  outgoing.once('close', () => proxied.destroy());
  incoming.pipe(proxied);
}

async function sendPage(pathname: string, outgoing: ServerResponse): Promise<void> {
  const found = await findFile(pathname);
  const file = found ?? path.join(FOLDER, '404.html');
  outgoing.writeHead(found ? 200 : 404, {
    ...HEADERS,
    'Content-Type': CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream',
    'Cache-Control': pathname.startsWith('/assets/') ? ASSETS.cacheControl : 'no-cache',
  });
  createReadStream(file).pipe(outgoing);
}

createServer((incoming, outgoing) => {
  const { pathname } = new URL(incoming.url ?? '/', 'http://localhost');
  if (pathname.startsWith('/api/')) forwardToApi(incoming, outgoing);
  else void sendPage(decodePath(pathname), outgoing);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Bản đã tạo sẵn: http://localhost:${PORT}`);
});
