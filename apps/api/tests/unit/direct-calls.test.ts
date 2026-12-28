import request from 'supertest';
import { expect, test } from 'vitest';
import { createTestApp, ORIGIN } from '../support/test-app.ts';

const MESSAGES = '/api/admin/assistant/messages';
const ALLOW = 'access-control-allow-origin';
const COOKIES = 'access-control-allow-credentials';

test('trình duyệt hỏi trước thì chỉ trang của mình được phép', async () => {
  const { app } = createTestApp();
  const own = await request(app).options(MESSAGES).set('Origin', ORIGIN).expect(204);
  expect(own.headers).toMatchObject({
    [ALLOW]: ORIGIN,
    [COOKIES]: 'true',
    'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE',
    'access-control-allow-headers': 'Authorization, Content-Type',
  });

  for (const origin of ['https://trang-la.example', `${ORIGIN}.trang-la.example`, 'null']) {
    const other = await request(app).options(MESSAGES).set('Origin', origin).expect(401);
    // Cho trang lạ gửi kèm cookie là để nó mượn phiên đăng nhập.
    expect(other.headers).not.toHaveProperty(ALLOW);
    expect(other.headers).not.toHaveProperty(COOKIES);
  }
});

test('gọi thẳng vẫn phải đăng nhập, và trang web đọc được lời từ chối', async () => {
  const { app } = createTestApp();
  const response = await request(app).post(MESSAGES).set('Origin', ORIGIN).send({}).expect(401);
  expect(response.headers).toMatchObject({ [ALLOW]: ORIGIN, vary: 'Origin' });
});

test.each([
  '/api/auth/refresh',
  '/api/auth/login',
  '/api/admin/articles',
  '/api/public/articles/a/views',
])('%s mở cho website, không mở cho trang lạ', async (path) => {
  const { app } = createTestApp();
  const own = await request(app).options(path).set('Origin', ORIGIN).expect(204);
  expect(own.headers).toMatchObject({ [ALLOW]: ORIGIN, [COOKIES]: 'true' });
  const other = await request(app).options(path).set('Origin', 'https://trang-la.example');
  expect(other.headers).not.toHaveProperty(ALLOW);
  expect(other.headers).not.toHaveProperty(COOKIES);
});

test.each(['/api/internal/cleanup', '/api/health'])('%s không mở cho trình duyệt', async (path) => {
  const { app } = createTestApp();
  const response = await request(app).options(path).set('Origin', ORIGIN);
  expect(response.headers).not.toHaveProperty(ALLOW);
});

test('trang lạ gọi thẳng gia hạn phiên thì bị chặn trước khi đụng tới cookie', async () => {
  const { app } = createTestApp();
  await request(app)
    .post('/api/auth/refresh')
    .set('Origin', 'https://trang-la.example')
    .set('Cookie', 'refresh_token=x')
    .expect(403);
});
