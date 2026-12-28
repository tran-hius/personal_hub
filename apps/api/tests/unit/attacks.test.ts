import { errorResponseSchema } from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { BUILD_KEY, ORIGIN, PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';

/** Các mẫu tấn công đã thử ngày 28/12/2026. Giữ lại để sau này sửa code không vô tình mở lại lỗ cũ. */
let context: ReturnType<typeof createTestApp>;
let addresses = 0;

beforeEach(async () => {
  context = createTestApp({ clientIpHeader: 'cf-connecting-ip', buildKey: BUILD_KEY });
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
});

const from = () => ({ 'CF-Connecting-IP': `10.0.${addresses >> 8}.${addresses++ & 255}` });
const get = (path: string, headers: Record<string, string> = {}) =>
  request(context.app)
    .get(path)
    .set({ ...from(), ...headers });
const login = (body: string) =>
  request(context.app)
    .post('/api/auth/login')
    .set({
      ...from(),
      Origin: ORIGIN,
      'Content-Type': 'application/json',
      Connection: 'keep-alive',
    })
    .send(body);
const codeOf = (response: request.Response) => errorResponseSchema.parse(response.body).error.code;

describe('chèn lệnh vào ô đăng nhập', () => {
  test.each([
    ['$ne', { username: { $ne: null }, password: { $ne: null } }],
    ['$gt', { username: USERNAME, password: { $gt: '' } }],
    ['$regex', { username: { $regex: '.*' }, password: PASSWORD }],
    ['$where', { username: USERNAME, password: PASSWORD, $where: 'sleep(5000)' }],
    ['mảng', { username: [USERNAME], password: [PASSWORD] }],
    ['null', { username: null, password: null }],
  ])('%s bị từ chối trước khi tới database', async (_name, body) => {
    expect(codeOf(await login(JSON.stringify(body)).expect(400))).toBe('VALIDATION_FAILED');
  });

  test('câu SQL chỉ là một mật khẩu sai', async () => {
    const body = { username: "' OR 1=1 --", password: "' OR 1=1 --" };
    expect(codeOf(await login(JSON.stringify(body)).expect(401))).toBe('INVALID_CREDENTIALS');
  });

  test.each([
    '{"username":"a","password":"b","__proto__":{"isAdmin":true}}',
    '{"username":"a","password":"b","constructor":{"prototype":{"isAdmin":true}}}',
  ])('không sửa được đối tượng gốc của JavaScript: %s', async (body) => {
    expect((await login(body)).status).toBeOneOf([400, 401]);
    expect(({} as Record<string, unknown>).isAdmin).toBeUndefined();
  });
});

test.each([
  '/api/public/articles?topic[$ne]=x',
  '/api/public/articles?type[$gt]=',
  '/api/public/articles?page=-1',
  '/api/public/articles?page=1;drop',
  '/api/public/articles?pageSize=100000000',
  '/api/public/articles?topic=a&topic=b',
  '/api/public/articles/%7B%22$ne%22:1%7D',
  '/api/public/articles/..%2f..%2fetc%2fpasswd',
  '/api/public/articles/%00',
  '/api/public/articles/%E0%A4%A',
  `/api/public/articles/${'a'.repeat(9_000)}`,
])('địa chỉ bẩn chỉ nhận lỗi 4xx: %s', async (path) => {
  const { status } = await get(path);
  expect(status).toBeGreaterThanOrEqual(400);
  expect(status).toBeLessThan(500);
});

test.each([
  ['không có', {}],
  ['alg none', { Authorization: 'Bearer eyJhbGciOiJub25lIn0.eyJzdWIiOiJvd25lciJ9.' }],
  ['rác', { Authorization: 'Bearer aaa.bbb.ccc' }],
])('khu quản trị, token %s: 401', async (_name, headers) => {
  await get('/api/admin/articles', headers).expect(401);
});

describe('body quá khổ', () => {
  test('5 MB bị cắt sớm', async () => {
    await login(`{"username":"${'a'.repeat(5_000_000)}"}`).expect(413);
  });

  test('JSON lồng sâu không làm sập máy chủ', async () => {
    const depth = 5_000;
    const { status } = await login('['.repeat(depth) + ']'.repeat(depth));
    expect(status).toBeOneOf([400, 413]);
    await get('/api/health').expect(200);
  });
});

describe('toàn bộ nội dung (/snapshot)', () => {
  test.each([
    ['thiếu khóa', {}],
    ['sai khóa', { 'X-Build-Key': 'x'.repeat(43) }],
  ])('%s: 401', async (_name, headers) => {
    await get('/api/public/snapshot', headers).expect(401);
  });

  test('đúng khóa thì đọc được, và gọi dồn không khóa không chặn được nơi tạo trang', async () => {
    for (let i = 0; i < 300; i++) await get('/api/public/snapshot').expect(401);
    await get('/api/public/snapshot', { 'X-Build-Key': BUILD_KEY }).expect(200);
  });

  test('chưa cấu hình khóa thì vẫn mở, để lần đầu đưa lên không hỏng việc tạo trang', async () => {
    context = createTestApp();
    await get('/api/public/snapshot').expect(200);
  });
});
