import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { connect } from 'node:net';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { stripVTControlCharacters } from 'node:util';

/**
 * Chạy website trên máy bằng một lệnh: bật Docker, cài thư viện, bật MongoDB, kiểm tra, rồi mở trình duyệt.
 * Chỉ dùng thứ có sẵn trong Node.js, vì lúc bắt đầu có thể chưa cài thư viện nào.
 * Thêm `--kiem-tra` để kiểm tra lại dù code không đổi.
 */
const ROOT = path.resolve(import.meta.dirname, '..');
const LOG_FILE = path.join(ROOT, 'chay-website.log');
const PASSED_FILE = path.join(ROOT, 'node_modules/.cache/personal-hub/da-kiem-tra.txt');
const PAGES = ['http://localhost:5173/', 'http://localhost:5173/admin'];
const PORTS = [3000, 5173];
const WAIT_LIMIT_MS = 4 * 60_000;
const IS_WINDOWS = process.platform === 'win32';

const say = (text) => {
  console.log(`\n=== ${text}`);
};

/** Thử `isReady` tới khi được, hoặc hết giờ thì trả về `false`. */
async function waitUntil(isReady) {
  const deadline = Date.now() + WAIT_LIMIT_MS;
  while (Date.now() < deadline) {
    if (await isReady()) return true;
    await wait(2_000);
  }
  return false;
}

/** Vừa hiện ra màn hình vừa ghi vào file, để có lỗi thì gửi được nguyên đoạn. */
function run(command, log) {
  log.write(`\n> ${command}\n`);
  return new Promise((resolve, reject) => {
    // `pnpm` trên Windows là file .cmd, phải chạy qua shell mới gọi được.
    const child = spawn(command, { cwd: ROOT, shell: true, stdio: ['inherit', 'pipe', 'pipe'] });
    for (const [source, screen] of [
      [child.stdout, process.stdout],
      [child.stderr, process.stderr],
    ]) {
      source.setEncoding('utf8');
      source.on('data', (text) => {
        screen.write(text);
        log.write(stripVTControlCharacters(text));
      });
    }
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Lệnh "${command}" bị lỗi.`));
    });
  });
}

const isDockerReady = () => spawnSync('docker', ['info'], { stdio: 'ignore' }).status === 0;

async function startDocker() {
  if (isDockerReady()) return;
  const app = path.join(process.env.ProgramFiles ?? '', 'Docker/Docker/Docker Desktop.exe');
  if (!IS_WINDOWS || !existsSync(app))
    throw new Error('Docker chưa chạy. Hãy mở Docker Desktop, đợi nó báo đang chạy rồi thử lại.');
  console.log('Docker chưa chạy, đang mở Docker Desktop. Có thể mất một hai phút.');
  spawn(app, { detached: true, stdio: 'ignore' }).unref();
  if (!(await waitUntil(isDockerReady)))
    throw new Error('Docker Desktop mở quá lâu. Hãy xem cửa sổ của nó có hỏi gì không.');
}

const isOpen = (port, host) =>
  new Promise((resolve) => {
    const socket = connect({ port, host });
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('error', () => {
      resolve(false);
    });
  });

/** Không tự tắt chương trình đang giữ cổng, vì có thể đó là việc bạn đang làm dở. */
async function assertPortsFree() {
  for (const port of PORTS)
    if ((await isOpen(port, '127.0.0.1')) || (await isOpen(port, '::1')))
      throw new Error(
        `Cổng ${port} đang được dùng, có thể website đã chạy ở cửa sổ khác. Hãy vào cửa sổ đó nhấn Ctrl+C rồi thử lại.`,
      );
}

function assertReady() {
  const [major = 0, minor = 0] = process.versions.node.split('.').map(Number);
  if (major < 24 || (major === 24 && minor < 7))
    throw new Error(`Cần Node.js 24.7 trở lên, máy đang có ${process.versions.node}.`);
  if (!existsSync(path.join(ROOT, '.env')))
    throw new Error('Chưa có file .env. Hãy làm phần "Cài đặt trên Windows" trong README.md.');
}

const IGNORED = new Set([
  ...['node_modules', 'dist', 'build', 'coverage', 'docs'],
  ...['.git', '.turbo', '.react-router', '.env', path.basename(LOG_FILE)],
]);

async function listSources(folder) {
  const entries = await readdir(folder, { withFileTypes: true });
  const used = entries.filter(({ name }) => !IGNORED.has(name) && !name.endsWith('.tsbuildinfo'));
  const nested = used.map((entry) => {
    const target = path.join(folder, entry.name);
    return entry.isDirectory() ? listSources(target) : [target];
  });
  return (await Promise.all(nested)).flat().sort();
}

/** Dấu vân tay của code và phiên bản Node.js. Giống lần kiểm tra trước thì không phải kiểm tra lại. */
async function fingerprint() {
  const hash = createHash('sha256').update(process.version);
  for (const file of await listSources(ROOT))
    hash.update(path.relative(ROOT, file)).update(await readFile(file));
  return hash.digest('hex');
}

async function check(log) {
  const current = await fingerprint();
  const passed = await readFile(PASSED_FILE, 'utf8').catch(() => '');
  if (passed === current && !process.argv.includes('--kiem-tra')) {
    console.log('Code không đổi từ lần kiểm tra đạt gần nhất, bỏ qua bước này.');
    return;
  }
  await run('pnpm test:db', log);
  await run('pnpm check', log);
  await mkdir(path.dirname(PASSED_FILE), { recursive: true });
  await writeFile(PASSED_FILE, current);
}

const isAnswering = (url) =>
  fetch(url).then(
    ({ ok }) => ok,
    () => false,
  );

async function openPages() {
  const isReady = async () =>
    (await isAnswering('http://127.0.0.1:3000/api/health')) && (await isAnswering(PAGES[0]));
  if (!(await waitUntil(isReady))) return;
  say(`Website đã chạy: ${PAGES.join(' và ')}. Nhấn Ctrl+C ở đây để tắt.`);
  if (IS_WINDOWS) for (const page of PAGES) spawnSync(`start "" "${page}"`, { shell: true });
}

/** Chạy tới khi bạn nhấn Ctrl+C. */
function serve() {
  // Ctrl+C tới cả hai chương trình. Chương trình này đợi web tắt xong rồi mới thoát.
  process.on('SIGINT', () => undefined);
  void openPages();
  return new Promise((resolve) => {
    spawn('pnpm dev', { cwd: ROOT, shell: true, stdio: 'inherit' }).on('close', resolve);
  });
}

const log = createWriteStream(LOG_FILE);
try {
  assertReady();
  await assertPortsFree();
  say('1/5 Docker');
  await startDocker();
  say('2/5 Cài thư viện');
  await run('pnpm install --frozen-lockfile', log);
  say('3/5 Bật MongoDB');
  await run('pnpm db:up', log);
  say('4/5 Kiểm tra (lần đầu hoặc khi code đổi thì mất vài phút)');
  await check(log);
  say('5/5 Chạy website');
  await serve();
  process.exit();
} catch (error) {
  log.end(`\nDừng: ${error.message}\n`);
  console.error(`\n=== DỪNG: ${error.message}`);
  console.error(`Chi tiết nằm trong file ${LOG_FILE}. Gửi file đó cho Claude là đủ.`);
  process.exitCode = 1;
}
