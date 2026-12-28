// @vitest-environment node
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  extractScripts,
  finishPages,
  replaceFolder,
  withoutScripts,
} from '../scripts/finish-pages.ts';
import { ADMIN_PAGE, ADMIN_PATHS, ASSETS, siteHeaders } from '../scripts/site-hosting.ts';
import { readBuildKey, readSnapshot } from '../scripts/read-snapshot.ts';
import { sampleSnapshot } from './support/snapshot.ts';

describe('đọc nội dung từ API', () => {
  let answers: { status: number; body: string }[] = [];
  let calls = 0;
  let sentKey: unknown;
  const server = createServer((request, response) => {
    calls += 1;
    sentKey = request.headers['x-build-key'];
    const { status, body } = answers.shift() ?? { status: 500, body: '' };
    response.writeHead(status, { 'content-type': 'application/json' }).end(body);
  });
  const url = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const ok = (snapshot: unknown) => ({ status: 200, body: JSON.stringify({ data: snapshot }) });
  beforeEach(async () => {
    calls = 0;
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  });
  afterEach(() => {
    server.closeAllConnections();
    server.close();
  });

  test('đọc đúng một lần khi mọi thứ ổn', async () => {
    answers = [ok(sampleSnapshot)];
    expect(await readSnapshot({ url: url() }, [1])).toEqual(sampleSnapshot);
    expect(calls).toBe(1);
  });

  test('có khóa thì gửi kèm, không có thì thôi', async () => {
    answers = [ok(sampleSnapshot), ok(sampleSnapshot)];
    await readSnapshot({ url: url(), key: 'khoa-tao-trang' }, []);
    expect(sentKey).toBe('khoa-tao-trang');
    await readSnapshot({ url: url(), key: '' }, []);
    expect(sentKey).toBeUndefined();
  });

  test('khóa sai dạng thì báo lỗi mà không in khóa ra log', () => {
    const key = `${'k'.repeat(30)}\n${'k'.repeat(30)}`;
    expect(() => readBuildKey(key)).toThrow(/^BUILD_KEY sai dạng/);
    expect(() => readBuildKey(key)).not.toThrow('kkk');
    expect(readBuildKey('k'.repeat(64))).toBe('k'.repeat(64));
    expect(readBuildKey(undefined)).toBeUndefined();
  });

  test('bị chuyển hướng thì dừng, không gửi khóa sang địa chỉ khác', async () => {
    let received = 0;
    const other = createServer((_request, response) => {
      received += 1;
      response.end();
    });
    await new Promise<void>((resolve) => other.listen(0, '127.0.0.1', resolve));
    const location = `http://127.0.0.1:${(other.address() as AddressInfo).port}/`;
    const redirecting = createServer((_request, response) => {
      response.writeHead(302, { location }).end();
    });
    await new Promise<void>((resolve) => redirecting.listen(0, '127.0.0.1', resolve));
    const from = `http://127.0.0.1:${(redirecting.address() as AddressInfo).port}/`;
    await expect(readSnapshot({ url: from, key: 'khoa' }, [])).rejects.toThrow();
    expect(received).toBe(0);
    for (const each of [other, redirecting]) {
      each.closeAllConnections();
      each.close();
    }
  });

  test('API đang thức dậy thì thử lại', async () => {
    answers = [
      { status: 502, body: 'đang ngủ' },
      { status: 200, body: '<html>' },
      ok(sampleSnapshot),
    ];
    expect((await readSnapshot({ url: url() }, [1, 1])).contentVersion).toBe(7);
  });

  test.each([
    ['thiếu bài', { ...sampleSnapshot, articleCount: 9 }],
    ['bài thiếu nội dung', { ...sampleSnapshot, articles: [{ slug: 'a' }], articleCount: 1 }],
  ])('%s thì dừng', async (_name, snapshot) => {
    answers = [ok(snapshot)];
    await expect(readSnapshot({ url: url() }, [])).rejects.toThrow('Dữ liệu không đúng');
  });

  test('hết lượt thử thì ném lỗi', async () => {
    answers = [];
    await expect(readSnapshot({ url: url() }, [1, 1])).rejects.toThrow('HTTP 500');
    expect(calls).toBe(3);
  });
});

describe('hoàn thiện các trang', () => {
  const page =
    '<html><head><link rel="modulepreload" href="/a.js"/></head><body>chữ<script>alert(1)</script><script type="module" async="">import "/a.js"</script><script src="/b.js"></script></body></html>';

  test('script trong HTML thành file riêng, không còn `async`', () => {
    const { html, scripts } = extractScripts(page);
    expect(scripts.map(({ code }) => code)).toEqual(['alert(1)', 'import "/a.js"']);
    expect(html).toContain(`<script type="module" src="/${scripts[1]?.file}"></script>`);
    expect(html).toContain('<script src="/b.js"></script>');
    expect(html).not.toContain('alert(1)');
  });

  test('trang 404 không còn script nào', () => {
    expect(withoutScripts(page)).toBe('<html><head></head><body>chữ</body></html>');
  });

  async function prepare(pages: string[]) {
    const root = await mkdtemp(path.join(tmpdir(), 'site-'));
    const [built, output] = [path.join(root, 'built'), path.join(root, 'site')];
    await mkdir(path.join(built, 'assets'), { recursive: true });
    for (const name of pages) {
      await mkdir(path.join(built, name), { recursive: true });
      await writeFile(path.join(built, name, 'index.html'), page);
    }
    await mkdir(output);
    await writeFile(path.join(output, 'cu.txt'), 'bản cũ');
    return { built, output };
  }

  test('đủ trang thì thay bản cũ, mở thẳng /404 cũng không có trang', async () => {
    const { built, output } = await prepare(['404', 'posts/a']);
    await finishPages(built, output, ['/404', '/posts/a']);
    expect((await readdir(output)).sort()).toEqual(['404.html', 'assets', 'posts']);
    expect(await readFile(path.join(output, 'posts/a/index.html'), 'utf8')).not.toContain(
      'alert(1)',
    );
  });

  test('không đặt được bản mới thì bản cũ trở lại', async () => {
    const { built, output } = await prepare(['404']);
    await expect(replaceFolder(`${built}-khong-co`, output)).rejects.toThrow('ENOENT');
    expect(await readdir(output)).toEqual(['cu.txt']);
    await replaceFolder(built, output);
    expect(await readdir(path.dirname(output))).toEqual(['site']);
  });

  test('thiếu một trang thì dừng và bản cũ còn nguyên', async () => {
    const { built, output } = await prepare(['404']);
    await expect(finishPages(built, output, ['/404', '/posts/a'])).rejects.toThrow(
      'Thiếu trang /posts/a',
    );
    expect(await readdir(output)).toEqual(['cu.txt']);
  });
});

test('render.yaml khai báo đúng header và quy tắc như bản chạy thử trên máy', async () => {
  const file = path.join(import.meta.dirname, '../../../render.yaml');
  const text = (await readFile(file, 'utf8')).replaceAll('"', '').replace(/\s+/g, ' ');
  const valueOf = (key: string) =>
    new RegExp(`- key: ${key} value: (\\S+)`).exec(text)?.[1] ?? 'thiếu';
  const api = new URL(valueOf('SNAPSHOT_URL')).origin;
  for (const [name, value] of Object.entries(siteHeaders(api)))
    expect(text).toContain(`- path: /* name: ${name} value: ${value}`);
  expect(text).toContain(
    `- path: ${ASSETS.path} name: Cache-Control value: ${ASSETS.cacheControl}`,
  );
  // Năm dòng địa chỉ phải khớp nhau, sửa thiếu một dòng thì đăng nhập hoặc trợ lý hỏng.
  expect(text).toContain(`source: /api/* destination: ${api}/api/*`);
  expect(valueOf('SITE_ORIGIN')).toBe(valueOf('WEB_ORIGIN'));
  for (const source of ADMIN_PATHS)
    expect(text).toContain(`- type: rewrite source: ${source} destination: ${ADMIN_PAGE}`);
});
