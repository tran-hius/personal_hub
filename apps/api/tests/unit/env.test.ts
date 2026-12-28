import { expect, test } from 'vitest';
import { readEnv } from '../../src/config/env.ts';

const valid = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/personal_hub?replicaSet=rs0',
  ACCESS_TOKEN_SECRET: 's'.repeat(43),
  WEB_ORIGIN: 'http://localhost:5173',
};
const defaults = {
  accessTokenSecret: valid.ACCESS_TOKEN_SECRET,
  webOrigin: valid.WEB_ORIGIN,
  trustProxyHops: 0,
  clientIpHeader: null,
  cloudinary: null,
  deployHookUrl: null,
  cleanupKey: null,
  buildKey: null,
  alertEmail: null,
  gemini: { apiKey: null, model: 'gemini-3.8-flash' },
};

test('dùng giá trị mặc định cho các biến không bắt buộc', () => {
  expect(readEnv(valid)).toEqual({
    host: '127.0.0.1',
    port: 3000,
    logLevel: 'info',
    mongodbUri: valid.MONGODB_URI,
    ...defaults,
  });
});

test('đọc đúng giá trị được đặt và bỏ qua biến của hệ điều hành', () => {
  expect(
    readEnv({ ...valid, HOST: '0.0.0.0', PORT: '8080', LOG_LEVEL: 'warn', PATH: '/usr/bin' }),
  ).toEqual({
    host: '0.0.0.0',
    port: 8080,
    logLevel: 'warn',
    mongodbUri: valid.MONGODB_URI,
    ...defaults,
  });
});

test('nói rõ mọi biến thiếu hoặc sai trong một lần', () => {
  expect(() => readEnv({ PORT: 'abc', LOG_LEVEL: 'ồn' })).toThrow(
    /MONGODB_URI[\s\S]*PORT[\s\S]*LOG_LEVEL|PORT[\s\S]*LOG_LEVEL[\s\S]*MONGODB_URI/,
  );
});

test.each([
  ['không phải địa chỉ MongoDB', 'http://127.0.0.1/personal_hub'],
  ['thiếu tên database', 'mongodb://127.0.0.1:27017/?replicaSet=rs0'],
  ['để trống', ''],
])('từ chối MONGODB_URI: %s', (_name, uri) => {
  expect(() => readEnv({ ...valid, MONGODB_URI: uri })).toThrow('MONGODB_URI');
});

test('nhận địa chỉ Atlas và địa chỉ có nhiều máy chủ', () => {
  for (const uri of [
    'mongodb+srv://u:p@cluster.example.net/personal_hub',
    'mongodb://a:27017,b:27017/personal_hub?replicaSet=rs0',
  ]) {
    expect(readEnv({ ...valid, MONGODB_URI: uri }).mongodbUri).toBe(uri);
  }
});

test('thông báo lỗi không chứa giá trị, vì địa chỉ MongoDB có mật khẩu', () => {
  try {
    readEnv({ ...valid, MONGODB_URI: 'mongodb://hieu:matkhau-that@host/' });
    expect.unreachable();
  } catch (error) {
    expect(String(error)).not.toContain('matkhau-that');
  }
});

test.each(['0', '65536', '80.5', ' ', '1e3'])('từ chối PORT=%j', (PORT) => {
  expect(() => readEnv({ ...valid, PORT })).toThrow('PORT');
});

test.each([
  ['ACCESS_TOKEN_SECRET', 's'.repeat(42)],
  ['ACCESS_TOKEN_SECRET', ''],
  ['WEB_ORIGIN', 'http://localhost:5173/'],
  ['WEB_ORIGIN', 'localhost:5173'],
  ['TRUST_PROXY_HOPS', 'true'],
  ['TRUST_PROXY_HOPS', '6'],
])('từ chối %s=%j', (name, value) => {
  expect(() => readEnv({ ...valid, [name]: value })).toThrow(name);
});

test('biến không bắt buộc để trống thì coi như chưa có', () => {
  const empty = {
    CLOUDINARY_URL: '',
    DEPLOY_HOOK_URL: '',
    CLEANUP_KEY: '',
    BUILD_KEY: '',
    CLIENT_IP_HEADER: '',
    GEMINI_API_KEY: '',
    GEMINI_MODEL: '',
  };
  expect(readEnv({ ...valid, ...empty })).toEqual(readEnv(valid));
});

test('đọc được tài khoản Cloudinary, địa chỉ tạo lại trang và khóa dọn', () => {
  const env = readEnv({
    ...valid,
    CLOUDINARY_URL: 'cloudinary://123456:Bi-Mat_9@Ten-Cloud',
    DEPLOY_HOOK_URL: 'https://api.render.com/deploy/srv-x?key=abc',
    CLEANUP_KEY: 'k'.repeat(43),
  });
  expect(env).toMatchObject({
    cloudinary: { cloudName: 'Ten-Cloud', apiKey: '123456', apiSecret: 'Bi-Mat_9' },
    deployHookUrl: 'https://api.render.com/deploy/srv-x?key=abc',
    cleanupKey: 'k'.repeat(43),
  });
});

test('khóa tạo trang phải khác khóa dọn', () => {
  const same = 'k'.repeat(43);
  expect(() => readEnv({ ...valid, CLEANUP_KEY: same, BUILD_KEY: same })).toThrow('BUILD_KEY');
  const env = readEnv({
    ...valid,
    CLEANUP_KEY: same,
    BUILD_KEY: 'b'.repeat(43),
    CLIENT_IP_HEADER: 'cf-connecting-ip',
  });
  expect(env).toMatchObject({ buildKey: 'b'.repeat(43), clientIpHeader: 'cf-connecting-ip' });
});

test('có khóa Gemini thì có model mặc định, và đổi được model', () => {
  const GEMINI_API_KEY = 'AQ.Ab8-khoa_de_test_1234';
  expect(readEnv({ ...valid, GEMINI_API_KEY }).gemini).toEqual({
    apiKey: GEMINI_API_KEY,
    model: 'gemini-3.8-flash',
  });
  expect(readEnv({ ...valid, GEMINI_API_KEY, GEMINI_MODEL: 'model-khac' }).gemini.model).toBe(
    'model-khac',
  );
});

test.each([
  ['CLOUDINARY_URL', 'cloudinary://thieu-bi-mat@cloud'],
  ['CLOUDINARY_URL', 'cloudinary://<your_api_key>:<your_api_secret>@cloud'],
  ['DEPLOY_HOOK_URL', 'http://api.render.com/deploy'],
  ['CLEANUP_KEY', 'ngan'],
  ['GEMINI_API_KEY', 'ngan'],
  ['CLEANUP_KEY', valid.ACCESS_TOKEN_SECRET],
  ['BUILD_KEY', 'ngan'],
  ['BUILD_KEY', valid.ACCESS_TOKEN_SECRET],
  ['CLIENT_IP_HEADER', 'x-forwarded-for'],
])('từ chối %s=%s', (name, value) => {
  expect(() => readEnv({ ...valid, [name]: value })).toThrow(name);
});

test('email báo động chỉ bật khi đủ khóa và địa chỉ nhận, và lỗi không lộ giá trị', () => {
  const [RESEND_API_KEY, ALERT_EMAIL_TO] = ['re_0123456789abc', 'hieu@example.com'];
  const read = (change: Record<string, string>) => readEnv({ ...valid, ...change }).alertEmail;
  expect(read({ RESEND_API_KEY, ALERT_EMAIL_TO })).toEqual({
    apiKey: RESEND_API_KEY,
    to: ALERT_EMAIL_TO,
  });
  expect(read({ RESEND_API_KEY, ALERT_EMAIL_TO: '' })).toBeNull();
  expect(read({ ALERT_EMAIL_TO })).toBeNull();
  expect(() => read({ RESEND_API_KEY: 'sai-khoa', ALERT_EMAIL_TO: 'sai-email' })).toThrow(
    expect.objectContaining({
      message: expect.not.stringMatching(/sai-khoa|sai-email/) as string,
    }) as Error,
  );
});
