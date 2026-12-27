import { dataOf, errorResponseSchema, healthSchema } from '@personal-hub/shared';
import request from 'supertest';
import { expect, test } from 'vitest';
import { ORIGIN, createTestApp } from '../support/test-app.ts';

test.each([
  [true, 200, { status: 'ok', database: 'up' }],
  [false, 503, { status: 'degraded', database: 'down' }],
])('database chạy = %s thì trả %s', async (reachable, status, data) => {
  const response = await request(createTestApp({ databaseIsUp: reachable }).app)
    .get('/api/health')
    .expect(status);
  expect(dataOf(healthSchema).parse(response.body)).toEqual({ data });
  expect(response.headers['cache-control']).toBe('no-store');
});

test('ứng dụng thật có gắn bộ đọc JSON và xử lý lỗi', async () => {
  const response = await request(createTestApp().app)
    .post('/api/auth/login')
    .set('Origin', ORIGIN)
    .set('Content-Type', 'application/json')
    .send('{hỏng')
    .expect(400);
  expect(errorResponseSchema.parse(response.body).error.code).toBe('VALIDATION_FAILED');
});

test('đường dẫn lạ trả lỗi đúng hợp đồng và không lộ tên framework', async () => {
  const response = await request(createTestApp().app).get('/api/khong-co').expect(404);
  expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND');
  expect(response.headers['x-powered-by']).toBeUndefined();
});

test('đường đi của request chỉ nằm ở mức debug, để đo số lớp proxy', async () => {
  const { app, logs } = createTestApp({ trustProxyHops: 2 });
  await request(app).get('/api/health').set('X-Forwarded-For', '203.0.113.9, 10.0.0.1');
  const [route, summary] = logs.entries();
  expect(route).toMatchObject({
    level: 20,
    forwardedFor: '203.0.113.9, 10.0.0.1',
    countedAs: '203.0.113.9',
  });
  expect(JSON.stringify(summary)).not.toContain('203.0.113.9');
});
