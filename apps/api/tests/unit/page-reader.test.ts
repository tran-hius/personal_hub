import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, test } from 'vitest';
import { HttpsPageReader, publicLookup } from '../../src/repositories/https-page-reader.ts';
import { htmlToText } from '../../src/repositories/html-text.ts';
import { isPublicAddress } from '../../src/repositories/public-address.ts';
import { cpuTimeOf } from '../support/cpu-time.ts';

const signal = new AbortController().signal;

test.each([
  ['8.8.8.8', true],
  ['2606:4700::1111', true],
  ['127.0.0.1', false],
  ['10.1.2.3', false],
  ['172.20.0.1', false],
  ['192.168.1.5', false],
  ['169.254.169.254', false],
  ['100.64.0.1', false],
  ['0.0.0.0', false],
  ['::1', false],
  ['fd00::1', false],
  ['fe80::1', false],
  ['::ffff:127.0.0.1', false],
  ['2002:7f00:1::', false],
  ['localhost', false],
])('%s là địa chỉ công khai: %s', (address, expected) => {
  expect(isPublicAddress(address)).toBe(expected);
});

test('tên miền trỏ về máy này thì không kết nối', async () => {
  const error = await new Promise((resolve) => {
    publicLookup('localhost', {}, resolve);
  });
  expect(String(error)).toContain('not on the public internet');
});

describe('đọc trang', () => {
  let server: Server | undefined;
  afterEach(() => server?.close());

  /** Trang thật trả lời qua HTTP trên máy này, để thử chuyển hướng, nén và giới hạn dung lượng. */
  async function serve(
    pages: Record<string, { status?: number; headers?: object; body?: string | Buffer }>,
  ) {
    const visited: string[] = [];
    server = createServer((req, res) => {
      const page = pages[req.url ?? ''] ?? { status: 404 };
      const headers = { 'Content-Type': 'text/html; charset=utf-8', ...page.headers };
      res.writeHead(page.status ?? 200, headers).end(page.body ?? '');
    }).listen(0, '127.0.0.1');
    await new Promise((resolve) => server?.once('listening', resolve));
    const { port } = server.address() as AddressInfo;
    const reader = new HttpsPageReader(
      (url) =>
        new Promise((resolve, reject) => {
          visited.push(url.href);
          request(`http://127.0.0.1:${port}${url.pathname}`, resolve).on('error', reject).end();
        }),
    );
    return { reader, visited };
  }

  test('theo chuyển hướng, giải nén và chỉ lấy phần chữ', async () => {
    const { reader } = await serve({
      '/a': { status: 302, headers: { Location: '/b' } },
      '/b': {
        headers: { 'Content-Encoding': 'gzip' },
        body: gzipSync('<title>Tên</title><p>Xin <b>chào</b></p>'),
      },
    });
    expect(await reader.read('https://a.vn/a', signal)).toEqual({
      url: 'https://a.vn/b',
      title: 'Tên',
      text: 'Xin chào',
    });
  });

  test.each([
    'http://a.vn/',
    'https://127.0.0.1/',
    'https://[::1]/',
    'https://localhost/',
    'https://a.vn:8443/',
    'https://u:p@a.vn/',
    'file:///etc/passwd',
  ])('từ chối %s mà không gửi gì đi', async (url) => {
    const { reader, visited } = await serve({});
    await expect(reader.read(url, signal)).rejects.toThrow('Only ordinary https pages');
    expect(visited).toEqual([]);
  });

  test('chuyển hướng về địa chỉ nội bộ hoặc chạy vòng tròn thì dừng', async () => {
    const { reader } = await serve({
      '/noi-bo': { status: 301, headers: { Location: 'https://169.254.169.254/' } },
      '/vong': { status: 301, headers: { Location: '/vong' } },
    });
    await expect(reader.read('https://a.vn/noi-bo', signal)).rejects.toThrow('Only ordinary');
    await expect(reader.read('https://a.vn/vong', signal)).rejects.toThrow('too many times');
  });

  test('không đọc file khác, và trang quá lớn chỉ đọc phần đầu', async () => {
    const { reader } = await serve({
      '/anh': { headers: { 'Content-Type': 'image/png' }, body: 'x' },
      '/ten': { body: `<title>${'tên '.repeat(100_000)}` },
      '/lon': { headers: { 'Content-Encoding': 'gzip' }, body: gzipSync('chữ '.repeat(3_000_000)) },
    });
    await expect(reader.read('https://a.vn/anh', signal)).rejects.toThrow("can't be read");
    expect((await reader.read('https://a.vn/lon', signal)).text).toHaveLength(30_000);
    expect((await reader.read('https://a.vn/ten', signal)).title).toHaveLength(300);
  });
});

describe('đổi HTML thành chữ', () => {
  test('bỏ mã, menu và chân trang, giữ xuống dòng', () => {
    const html = `<head><title>A &amp; B</title><style>p{}</style></head><nav>Menu</nav>
      <script>if (a < b) document.write('<p>mã</p>')</script><!-- ghi chú > -->
      <h1>Tiêu&nbsp;đề</h1><p>Một &#8211; hai<br>ba</p><footer>Chân</footer>`;
    expect(htmlToText(html)).toEqual({ title: 'A & B', text: 'Tiêu đề\nMột – hai\nba' });
  });

  test('trang có chữ İ thì phần sau mã vẫn còn nguyên', () => {
    const html = `${'İ'.repeat(40)}<SCRIPT>x</SCRIPT>Câu này phải còn đủ`;
    expect(htmlToText(html).text).toContain('Câu này phải còn đủ');
  });

  test('có phần bài viết đủ dài thì chỉ lấy phần đó', () => {
    const body = 'Nội dung chính. '.repeat(40).trim();
    expect(
      htmlToText(`<div>Quảng cáo</div><article><p>${body}</p></article><p>Khác</p>`).text,
    ).toBe(body);
  });

  test.each(['<nav>', '<script>', '<', '<a ', '<!--', '&#', '<article>'])(
    'lặp %s hàng trăm nghìn lần vẫn xong ngay',
    (part) => {
      const html = part.repeat(Math.floor(3_000_000 / part.length));
      expect(cpuTimeOf(() => htmlToText(html))).toBeLessThan(5_000);
    },
  );
});
