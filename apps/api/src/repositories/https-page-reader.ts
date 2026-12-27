import { lookup } from 'node:dns';
import type { IncomingMessage } from 'node:http';
import { request } from 'node:https';
import { isIP, type LookupFunction } from 'node:net';
import type { Readable } from 'node:stream';
import { createBrotliDecompress, createGunzip } from 'node:zlib';
import type { PageReader, WebPage } from '../interfaces/research.ts';
import { htmlToText } from './html-text.ts';
import { isPublicAddress } from './public-address.ts';

const TIMEOUT_MS = 15_000;
const MAX_BYTES = 3_000_000;
const MAX_REDIRECTS = 4;
const MAX_TEXT_LENGTH = 30_000;
const MAX_TITLE_LENGTH = 300;
const HEADERS = {
  Accept: 'text/html, text/plain;q=0.8',
  'Accept-Encoding': 'gzip, br',
  'User-Agent': 'HieuTran.in news writer (personal site)',
};

/**
 * Kiểm tra đúng địa chỉ sắp kết nối, ngay lúc kết nối. Kiểm tra trước rồi mới kết nối thì tên miền
 * có thể đổi sang địa chỉ nội bộ ở giữa hai bước.
 */
export const publicLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    const [first] = addresses ?? [];
    if (error || !first) {
      callback(error ?? new Error("This site doesn't exist"), '');
      return;
    }
    if (!addresses.every(({ address }) => isPublicAddress(address))) {
      callback(new Error('This address is not on the public internet'), '');
      return;
    }
    if (options.all) callback(null, addresses);
    else callback(null, first.address, first.family);
  });
};

function parsePublicUrl(value: string): URL {
  const url = new URL(value);
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const isPlain = url.username === '' && url.password === '' && url.port === '';
  const isNamed = isIP(host) === 0 && host.includes('.');
  if (url.protocol !== 'https:' || !isPlain || !isNamed)
    throw new Error('Only ordinary https pages can be read');
  return url;
}

type Send = (url: URL, signal: AbortSignal) => Promise<IncomingMessage>;

const sendToPublicHost: Send = (url, signal) =>
  new Promise((resolve, reject) => {
    request(url, { headers: HEADERS, lookup: publicLookup, signal }, resolve)
      .on('error', reject)
      .end();
  });

function decompress(response: IncomingMessage): Readable {
  const encoding = response.headers['content-encoding'];
  if (encoding !== 'gzip' && encoding !== 'br') return response;
  const output = encoding === 'gzip' ? createGunzip() : createBrotliDecompress();
  response.on('error', (error) => output.destroy(error));
  return response.pipe(output);
}

/** Đếm sau khi giải nén, nên file nén nhỏ mà bung ra rất lớn cũng bị chặn. */
async function readBody(response: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of decompress(response)) {
    size += (chunk as Buffer).length;
    if (size > MAX_BYTES) {
      response.destroy();
      break;
    }
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Đọc một trang web công khai và chỉ lấy phần chữ. Không gửi cookie hay thông tin gì của website. */
export class HttpsPageReader implements PageReader {
  readonly #send: Send;

  constructor(send: Send = sendToPublicHost) {
    this.#send = send;
  }

  async read(address: string, signal: AbortSignal): Promise<WebPage> {
    const limited = AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]);
    const { url, response } = await this.#follow(parsePublicUrl(address), limited);
    const type = response.headers['content-type'] ?? '';
    if (response.statusCode !== 200 || !/^text\/(?:html|plain)/i.test(type)) {
      response.destroy();
      throw new Error(`This page can't be read (HTTP ${response.statusCode ?? 0}, ${type})`);
    }
    const body = await readBody(response);
    const { title, text } = type.startsWith('text/plain')
      ? { title: '', text: body }
      : htmlToText(body);
    return {
      url: url.href,
      title: title.slice(0, MAX_TITLE_LENGTH),
      text: text.slice(0, MAX_TEXT_LENGTH),
    };
  }

  /** Mỗi lần chuyển hướng là một địa chỉ mới, nên kiểm tra lại từ đầu. */
  async #follow(start: URL, signal: AbortSignal) {
    let url = start;
    for (let count = 0; count <= MAX_REDIRECTS; count++) {
      const response = await this.#send(url, signal);
      const { location } = response.headers;
      const isRedirect = [301, 302, 303, 307, 308].includes(response.statusCode ?? 0);
      if (!isRedirect || !location) return { url, response };
      response.destroy();
      url = parsePublicUrl(new URL(location, url).href);
    }
    throw new Error('This page redirects too many times');
  }
}
