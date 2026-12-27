import { createHash } from 'node:crypto';
import { access, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const INLINE_SCRIPT = /<script\b((?:(?!\bsrc=)[^>])*)>([\s\S]*?)<\/script>/g;
const ANY_SCRIPT = /<script\b[^>]*>[\s\S]*?<\/script>/g;
const SCRIPT_PRELOAD = /<link\b[^>]*\brel="modulepreload"[^>]*>/g;

type InlineScript = { file: string; code: string };

/**
 * Chuyển script nằm trong HTML ra file riêng, để chính sách bảo mật chặn được mọi script nằm trong HTML.
 * Phải bỏ `async`, nếu không thì React báo lỗi và vẽ lại cả trang.
 */
export function extractScripts(html: string): { html: string; scripts: InlineScript[] } {
  const scripts: InlineScript[] = [];
  const cleaned = html.replace(INLINE_SCRIPT, (_match, attributes: string, code: string) => {
    const hash = createHash('sha256').update(code).digest('hex').slice(0, 16);
    const file = `assets/inline-${hash}.js`;
    scripts.push({ file, code });
    return `<script${attributes.replace(/ async(?:="")?/, '')} src="/${file}"></script>`;
  });
  return { html: cleaned, scripts };
}

/** Trang 404 không có script, vì ở một đường dẫn lạ thì ứng dụng sẽ hiểu nhầm và vẽ trang khác. */
export const withoutScripts = (html: string): string =>
  html.replace(ANY_SCRIPT, '').replace(SCRIPT_PRELOAD, '');

async function moveScriptsOut(folder: string): Promise<void> {
  const files = await readdir(folder, { recursive: true });
  for (const file of files.filter((name) => name.endsWith('.html'))) {
    const target = path.join(folder, file);
    const { html, scripts } = extractScripts(await readFile(target, 'utf8'));
    for (const script of scripts) await writeFile(path.join(folder, script.file), script.code);
    await writeFile(target, html);
  }
}

/** Mọi trang phải có file, nếu không thì người đọc sẽ gặp mã 404 ở một bài đang đăng. */
async function assertPagesExist(folder: string, paths: string[]): Promise<void> {
  for (const page of paths) {
    const file = path.extname(page) ? page : `${page}/index.html`;
    await access(path.join(folder, file)).catch(() => {
      throw new Error(`Thiếu trang ${page}`);
    });
  }
}

/** Trên Windows, trình diệt virus có thể giữ một file trong chốc lát, nên thử lại vài lần. */
const REMOVE = { recursive: true, force: true, maxRetries: 5, retryDelay: 200 };

/** Đặt bản mới vào chỗ bản cũ. Bản cũ chỉ bị xóa khi bản mới đã nằm đúng chỗ, hỏng giữa chừng thì trả về như cũ. */
export async function replaceFolder(from: string, to: string): Promise<void> {
  const old = `${to}.cu`;
  await mkdir(path.dirname(to), { recursive: true });
  await rm(old, REMOVE);
  const hadOld = await rename(to, old).then(
    () => true,
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return false;
      throw error;
    },
  );
  try {
    await rename(from, to);
  } catch (error) {
    if (hadOld) await rename(old, to);
    throw error;
  }
  // Không xóa được bản cũ cũng không sao, lần tạo sau sẽ xóa.
  await rm(old, REMOVE).catch(() => undefined);
}

/** Từ kết quả của React Router tới thư mục đăng lên mạng được. */
export async function finishPages(built: string, output: string, paths: string[]): Promise<void> {
  await assertPagesExist(built, paths);
  const notFound = path.join(built, '404', 'index.html');
  await writeFile(path.join(built, '404.html'), withoutScripts(await readFile(notFound, 'utf8')));
  // Mở thẳng `/404` cũng phải nhận mã 404.
  await rm(path.dirname(notFound), { recursive: true });
  await rm(path.join(built, '404.data'), { force: true });
  await moveScriptsOut(built);
  await replaceFolder(built, output);
}
