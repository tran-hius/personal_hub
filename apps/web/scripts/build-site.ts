import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { dataOf, snapshotSchema, type Snapshot } from '@personal-hub/shared';
import { contentPaths, TOOL_PATHS } from '../src/features/site/site-paths.ts';
import { finishPages } from './finish-pages.ts';
import { readBuildKey, readSnapshot } from './read-snapshot.ts';

/**
 * Tạo website công khai:
 * - `node scripts/build-site.ts` đọc nội dung thật từ `SNAPSHOT_URL`, ghi vào `build/site`.
 * - thêm `--local` thì đọc từ API đang chạy trên máy này.
 * - thêm `--sample` thì dùng nội dung mẫu, ghi vào `build/sample`. Chỉ để kiểm tra rằng tạo trang được.
 */
const ROOT = path.resolve(import.meta.dirname, '..');
const SAMPLE_FILE = path.join(ROOT, 'tests/fixtures/snapshot.json');
const SNAPSHOT_FILE = path.join(ROOT, 'build/snapshot.json');
const BUILT = path.join(ROOT, 'build/react-router/client');
/** `--import` cần địa chỉ dạng `file:`, vì đường dẫn Windows như `D:\\...` bị hiểu nhầm. */
const ALLOW_SLOW_PAGES = new URL('allow-slow-pages.ts', import.meta.url).href;
const REACT_ROUTER = path.join(ROOT, 'node_modules/@react-router/dev/bin.cjs');

type Origins = { site: string; api: string };
type Source = { snapshot: Snapshot; origins: Origins; output: string };

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || !URL.canParse(value))
    throw new Error(`Thiếu biến ${name}, hoặc không phải địa chỉ`);
  return value;
}

async function sampleSource(): Promise<Source> {
  const { data } = dataOf(snapshotSchema).parse(JSON.parse(await readFile(SAMPLE_FILE, 'utf8')));
  const origins = { site: 'https://example.com', api: 'https://api.example.com' };
  return { snapshot: data, origins, output: 'build/sample' };
}

async function realSource(): Promise<Source> {
  const snapshotUrl = requireEnv('SNAPSHOT_URL');
  const origins = {
    site: new URL(requireEnv('SITE_ORIGIN')).origin,
    api: new URL(snapshotUrl).origin,
  };
  return {
    snapshot: await readSnapshot({ url: snapshotUrl, key: readBuildKey(process.env.BUILD_KEY) }),
    origins,
    output: 'build/site',
  };
}

/** Địa chỉ và cổng khớp với lúc phát triển và với `preview-site.ts`. */
const localSource = async (): Promise<Source> => ({
  snapshot: await readSnapshot(
    { url: 'http://127.0.0.1:3000/api/public/snapshot', key: readBuildKey(process.env.BUILD_KEY) },
    [],
  ),
  origins: { site: 'http://localhost:5173', api: 'http://127.0.0.1:3000' },
  output: 'build/site',
});

function readSource(): Promise<Source> {
  const { values } = parseArgs({
    options: { sample: { type: 'boolean' }, local: { type: 'boolean' } },
  });
  if (values.sample) return sampleSource();
  return values.local ? localSource() : realSource();
}

function runReactRouter({ site, api }: Origins): void {
  const args = ['--import', ALLOW_SLOW_PAGES, REACT_ROUTER, 'build'];
  const { status } = spawnSync(process.execPath, args, {
    cwd: ROOT,
    stdio: 'inherit',
    env: {
      ...process.env,
      // Các thư viện chạy lúc tạo trang không cần khóa, nên không đưa cho chúng.
      BUILD_KEY: undefined,
      NODE_ENV: 'production',
      SNAPSHOT_FILE,
      VITE_SITE_ORIGIN: site,
      VITE_API_ORIGIN: api,
    },
  });
  if (status !== 0) throw new Error('React Router không tạo được trang');
}

try {
  const { snapshot, origins, output } = await readSource();
  await mkdir(path.dirname(SNAPSHOT_FILE), { recursive: true });
  await writeFile(SNAPSHOT_FILE, JSON.stringify(snapshot));
  runReactRouter(origins);
  const paths = [...contentPaths(snapshot), ...TOOL_PATHS];
  await finishPages(BUILT, path.join(ROOT, output), paths);
  console.log(
    `Đã tạo ${snapshot.articleCount} bài, phiên bản ${snapshot.contentVersion}, ở ${output}`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.error('Dừng tạo trang. Bản đang chạy không bị thay đổi.');
  process.exitCode = 1;
}
