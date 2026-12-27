import request from 'supertest';
import { expect, test } from 'vitest';
import { createTestApp, ORIGIN } from '../support/test-app.ts';

const MESSAGES = '/api/admin/assistant/messages';
const ALLOW = 'access-control-allow-origin';

test('trình duyệt hỏi trước thì chỉ trang của mình được phép', async () => {
  const { app } = createTestApp();
  const own = await request(app).options(MESSAGES).set('Origin', ORIGIN).expect(204);
  expect(own.headers).toMatchObject({
    [ALLOW]: ORIGIN,
    'access-control-allow-methods': 'POST',
    'access-control-allow-headers': 'Authorization, Content-Type',
  });
  // Không bao giờ nhận cookie từ địa chỉ khác, vì như vậy trang lạ mượn được phiên đăng nhập.
  expect(own.headers).not.toHaveProperty('access-control-allow-credentials');

  for (const origin of ['https://trang-la.example', `${ORIGIN}.trang-la.example`, 'null']) {
    const other = await request(app).options(MESSAGES).set('Origin', origin).expect(401);
    expect(other.headers).not.toHaveProperty(ALLOW);
  }
});

test('gọi thẳng vẫn phải đăng nhập, và trang web đọc được lời từ chối', async () => {
  const { app } = createTestApp();
  const response = await request(app).post(MESSAGES).set('Origin', ORIGIN).send({}).expect(401);
  expect(response.headers).toMatchObject({ [ALLOW]: ORIGIN, vary: 'Origin' });
});

test.each(['/api/auth/refresh', '/api/admin/articles', '/api/admin/assistant'])(
  '%s không mở cho địa chỉ khác',
  async (path) => {
    const { app } = createTestApp();
    const response = await request(app).options(path).set('Origin', ORIGIN);
    expect(response.headers).not.toHaveProperty(ALLOW);
  },
);
