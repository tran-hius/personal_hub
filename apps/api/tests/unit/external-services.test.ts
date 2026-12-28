import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { CloudinaryImageStorage } from '../../src/repositories/cloudinary-image-storage.ts';
import { HttpSitePublisher } from '../../src/repositories/http-site-publisher.ts';
import { ResendAlertSender } from '../../src/repositories/resend-alert-sender.ts';

const NOW = new Date('2026-12-27T02:00:00.000Z');
const ID = '0123456789abcdef01234567';
const PUBLIC_ID = `personal-hub/${ID}`;

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});
const answer = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

describe('Cloudinary', () => {
  const storage = new CloudinaryImageStorage({
    cloudName: 'hieu',
    apiKey: '1234',
    apiSecret: 'bi-mat',
  });

  test('chữ ký đúng cách Cloudinary yêu cầu, và không gửi khóa bí mật cho trình duyệt', () => {
    const permission = storage.permitUpload(ID, NOW);
    const timestamp = NOW.getTime() / 1000;
    const text = `allowed_formats=jpg,png,webp,gif&overwrite=false&public_id=${PUBLIC_ID}&timestamp=${timestamp}bi-mat`;
    expect(permission).toEqual({
      publicId: PUBLIC_ID,
      uploadUrl: 'https://api.cloudinary.com/v1_1/hieu/image/upload',
      fields: {
        allowed_formats: 'jpg,png,webp,gif',
        overwrite: 'false',
        public_id: PUBLIC_ID,
        timestamp: String(timestamp),
        api_key: '1234',
        signature: createHash('sha256').update(text).digest('hex'),
      },
      expiresAt: new Date('2026-12-27T03:00:00.000Z'),
    });
    expect(JSON.stringify(permission)).not.toContain('bi-mat');
  });

  test('hỏi thông tin ảnh', async () => {
    const image = { width: 3, height: 2, bytes: 10, format: 'png' };
    answer({ ...image, secure_url: 'https://res.cloudinary.com/x.png', url: 'http://khac' });
    expect(await storage.find(PUBLIC_ID)).toEqual({
      ...image,
      url: 'https://res.cloudinary.com/x.png',
    });
    const [url, init] = fetchMock.mock.lastCall ?? [];
    expect(url).toBe(`https://api.cloudinary.com/v1_1/hieu/resources/image/upload/${PUBLIC_ID}`);
    expect(new Headers(init?.headers).get('Authorization')).toBe(
      `Basic ${Buffer.from('1234:bi-mat').toString('base64')}`,
    );

    answer({ error: {} }, 404);
    expect(await storage.find(PUBLIC_ID)).toBeNull();
    answer({ error: { message: 'bi-mat' } }, 401);
    await expect(storage.find(PUBLIC_ID)).rejects.toThrow('Cloudinary trả lỗi HTTP 401');
  });

  test('xóa ảnh: ảnh không còn thì cũng coi là xong', async () => {
    for (const result of ['ok', 'not found']) {
      answer({ result });
      await storage.delete(PUBLIC_ID);
    }
    const body = fetchMock.mock.lastCall?.[1]?.body as URLSearchParams;
    expect(Object.fromEntries(body)).toEqual({ public_id: PUBLIC_ID, invalidate: 'true' });
    answer({ result: 'error' });
    await expect(storage.delete(PUBLIC_ID)).rejects.toThrow();
  });

  test.each([
    [`https://res.cloudinary.com/hieu/image/upload/v17/${PUBLIC_ID}.jpg`, ID],
    [`https://res.cloudinary.com/hieu/image/upload/w_800,f_auto/v17/${PUBLIC_ID}`, ID],
    [`https://res.cloudinary.com/nguoi-khac/image/upload/v17/${PUBLIC_ID}.jpg`, null],
    [`https://res.cloudinary.com/hieu/image/fetch/https://la.vn/${PUBLIC_ID}.jpg`, null],
    [`https://res.cloudinary.com.la.vn/hieu/image/upload/${PUBLIC_ID}.jpg`, null],
    [`http://res.cloudinary.com/hieu/image/upload/${PUBLIC_ID}.jpg`, null],
    ['https://res.cloudinary.com/hieu/image/upload/khac/anh.jpg', null],
    ['khong-phai-dia-chi', null],
  ])('ảnh %s thuộc về mã %s', (url, id) => {
    expect(storage.mediaIdOf(url)).toBe(id);
  });
});

describe('nơi đăng web', () => {
  const HOOK = 'https://api.render.com/deploy/srv-x?key=rat-bi-mat';
  const publisher = new HttpSitePublisher({ deployHookUrl: HOOK, siteUrl: 'https://trang.vn' });

  test('gửi yêu cầu tạo lại trang', async () => {
    answer({}, 201);
    await publisher.requestBuild();
    expect(fetchMock.mock.lastCall).toMatchObject([HOOK, { method: 'POST' }]);
  });

  test('lỗi có thông báo hiểu được và không lộ địa chỉ bí mật', async () => {
    answer({}, 409);
    await expect(publisher.requestBuild()).rejects.toThrow('rejected the request (HTTP 409)');
    fetchMock.mockRejectedValueOnce(new Error(`không tới được ${HOOK}`));
    const error: unknown = await publisher.requestBuild().catch((reason: unknown) => reason);
    expect(error).toMatchObject({ message: "Couldn't reach the web host" });
    expect((error as Error).cause).toBeUndefined();

    const unconfigured = new HttpSitePublisher({ deployHookUrl: null, siteUrl: 'https://a.vn' });
    await expect(unconfigured.requestBuild()).rejects.toThrow('DEPLOY_HOOK_URL');
  });

  test('đọc số phiên bản của trang đang chạy, mọi trường hợp lạ đều là chưa biết', async () => {
    answer({ contentVersion: 43 });
    expect(await publisher.publishedVersion()).toBe(43);
    expect(fetchMock.mock.lastCall?.[0]).toBe('https://trang.vn/build-info.json');

    answer({ contentVersion: '43' });
    expect(await publisher.publishedVersion()).toBeNull();
    fetchMock.mockResolvedValueOnce(new Response('<!doctype html>'));
    expect(await publisher.publishedVersion()).toBeNull();
    fetchMock.mockRejectedValueOnce(new Error('ngủ'));
    expect(await publisher.publishedVersion()).toBeNull();
  });
});

describe('email báo động', () => {
  const sender = new ResendAlertSender({ apiKey: 're_bimat', to: 'hieu@example.com' });
  const message = { subject: 'Tiêu đề', text: 'Nội dung' };

  test('gửi đúng một email chữ thường tới chủ trang', async () => {
    answer({ id: 'x' });
    await sender.send(message);
    const [url, init] = fetchMock.mock.lastCall ?? [];
    expect(url).toBe('https://api.resend.com/emails');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer re_bimat');
    expect(JSON.parse(init?.body as string)).toEqual({
      from: 'HieuTran.in <onboarding@resend.dev>',
      to: ['hieu@example.com'],
      ...message,
    });
  });

  test('bị từ chối hoặc mất mạng thì ném lỗi, không lộ khóa và địa chỉ nhận', async () => {
    answer({ message: 'khóa re_bimat của hieu@example.com sai' }, 403);
    fetchMock.mockRejectedValueOnce(new Error('re_bimat'));
    for (const reason of ['HTTP 403', "Couldn't reach"]) {
      const error = await sender.send(message).catch((thrown: unknown) => thrown as Error);
      expect(error).toMatchObject({ message: expect.stringContaining(reason) as string });
      expect(String(error)).not.toMatch(/bimat|hieu@/);
    }
  });
});
