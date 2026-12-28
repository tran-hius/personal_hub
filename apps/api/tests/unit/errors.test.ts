import { RecordedEvents } from '../support/in-memory-security.ts';
import express, { type Express } from 'express';
import { errorResponseSchema, idSchema, versionSchema } from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../../src/middlewares/error-handler.ts';
import { notFound } from '../../src/middlewares/not-found.ts';
import { requestContext } from '../../src/middlewares/request-context.ts';
import { withInput } from '../../src/middlewares/with-input.ts';
import { AppError } from '../../src/utils/app-error.ts';
import { captureLogs } from '../support/log-capture.ts';

const SECRET = 'mat-khau-that';
const UUID = /^[0-9a-f-]{36}$/;
const received = vi.fn();
let logs: ReturnType<typeof captureLogs>;
let app: Express;

beforeEach(() => {
  received.mockReset();
  logs = captureLogs();
  app = express();
  app.use(requestContext(logs.logger));
  app.patch(
    '/articles/:id',
    withInput(
      {
        params: z.strictObject({ id: idSchema }),
        query: z.strictObject({ page: z.coerce.number().optional() }),
        body: versionSchema.extend({
          title: z.string().max(5).optional(),
          tags: z.array(z.strictObject({ name: z.string() })).optional(),
        }),
      },
      (input, _req, res) => {
        received(input);
        res.json({ data: input });
      },
    ),
  );
  app.post(
    '/no-body',
    withInput({}, (_input, _req, res) => void res.status(204).end()),
  );
  app.get('/conflict', () => {
    throw new AppError('VERSION_CONFLICT', { currentVersion: 8 });
  });
  app.get('/limited', () => {
    throw new AppError('RATE_LIMITED', { retryAfterSeconds: 30 });
  });
  app.get('/crash', async () => {
    await Promise.resolve();
    throw new Error(`chi tiết nội bộ, mongodb://u:${SECRET}@host/db`);
  });
  app.get('/throws-string', (_req, _res, next) => {
    next('chuỗi');
  });
  app.get('/bug-uri', () => {
    encodeURIComponent('\ud800');
  });
  app.get('/half-sent', (_req, res) => {
    res.write('một phần');
    throw new Error('hỏng giữa chừng');
  });
  app.use(notFound, errorHandler(logs.logger, new RecordedEvents()));
});

const PATH = '/articles/6770a1b2c3d4e5f601234567';
const errorOf = (response: { body: unknown }) => errorResponseSchema.parse(response.body).error;

test('dữ liệu đúng tới được handler sau khi đã ép kiểu', async () => {
  await request(app).patch(`${PATH}?page=2`).send({ version: 1 }).expect(200);
  expect(received).toHaveBeenCalledWith({
    params: { id: '6770a1b2c3d4e5f601234567' },
    query: { page: 2 },
    body: { version: 1 },
  });
});

test('liệt kê mọi chỗ sai trong một lần, không gọi handler', async () => {
  const response = await request(app)
    .patch(`${PATH}?la=1`)
    .send({ title: 'quá dài rồi', tags: [{ name: 1 }], thua: true })
    .expect(400);

  expect(errorOf(response)).toMatchObject({ code: 'VALIDATION_FAILED' });
  expect(errorOf(response).details).toEqual(
    expect.arrayContaining([
      { field: 'version', issue: 'REQUIRED' },
      { field: 'title', issue: 'TOO_LONG' },
      { field: 'tags.0.name', issue: 'INVALID_TYPE' },
      { field: 'thua', issue: 'UNKNOWN_FIELD' },
      { field: 'la', issue: 'UNKNOWN_FIELD' },
    ]),
  );
  expect(received).not.toHaveBeenCalled();
});

test('id sai dạng trên đường dẫn là không tìm thấy', async () => {
  expect(
    errorOf(await request(app).patch('/articles/abc').send({ version: 1 }).expect(404)).code,
  ).toBe('NOT_FOUND');
});

test('API không khai báo body thì không đọc body, kể cả khi body hỏng', async () => {
  await request(app).post('/no-body').expect(204);
  await request(app)
    .post('/no-body')
    .set('Content-Type', 'application/json')
    .send('{hỏng')
    .expect(204);
});

test.each([
  ['không có body', (r: request.Test) => r],
  [
    'sai Content-Type',
    (r: request.Test) => r.set('Content-Type', 'text/plain').send('{"version":1}'),
  ],
])('%s: báo thiếu dữ liệu', async (_name, send) => {
  const response = await send(request(app).patch(PATH)).expect(400);
  expect(errorOf(response).code).toBe('VALIDATION_FAILED');
});

test('JSON hỏng: lỗi 400, không lộ nội dung đã gửi ở response lẫn log', async () => {
  const response = await request(app)
    .patch(PATH)
    .set('Content-Type', 'application/json')
    .send(`{"password": ${SECRET}}`)
    .expect(400);

  expect(errorOf(response)).toMatchObject({
    code: 'VALIDATION_FAILED',
    details: [{ field: 'body', issue: 'INVALID_JSON' }],
  });
  expect(JSON.stringify(response.body) + logs.text()).not.toContain(SECRET);
});

test('body nén bị hỏng là lỗi của người gọi, không phải lỗi máy chủ', async () => {
  const response = await request(app)
    .patch(PATH)
    .set({ 'Content-Type': 'application/json', 'Content-Encoding': 'gzip' })
    .send('khong phai gzip')
    .expect(400);
  expect(errorOf(response).code).toBe('VALIDATION_FAILED');
});

test('tên trường lạ quá dài được cắt ngắn trong response', async () => {
  const response = await request(app)
    .patch(PATH)
    .send({ version: 1, ['x'.repeat(100_000)]: 1 })
    .expect(400);
  expect(response.text.length).toBeLessThan(1_000);
});

test('body quá 1 MB', async () => {
  const response = await request(app)
    .patch(PATH)
    .send({ version: 1, title: 'a'.repeat(1024 * 1024) })
    .expect(413);
  expect(errorOf(response)).toMatchObject({ code: 'PAYLOAD_TOO_LARGE', details: null });
});

test('ký tự mã hóa hỏng trên đường dẫn', async () => {
  await request(app).patch('/articles/%E0%A4%A').send({ version: 1 }).expect(400).then(errorOf);
});

test('lỗi nghiệp vụ giữ đúng mã, HTTP và details', async () => {
  const response = await request(app).get('/conflict').expect(409);
  expect(errorOf(response)).toMatchObject({
    code: 'VERSION_CONFLICT',
    details: { currentVersion: 8 },
  });
});

test('lỗi 429 kèm Retry-After', async () => {
  const response = await request(app).get('/limited').expect(429).expect('Retry-After', '30');
  expect(errorOf(response).code).toBe('RATE_LIMITED');
});

test('lỗi ngoài dự kiến: chỉ trả mã tra cứu, log có đủ lỗi với cùng mã', async () => {
  const response = await request(app).get('/crash').expect(500);
  const { code, details } = errorOf(response);

  expect(code).toBe('INTERNAL_ERROR');
  expect(JSON.stringify(response.body)).not.toContain('chi tiết nội bộ');
  expect(details).toEqual({ requestId: expect.stringMatching(UUID) as string });
  expect(response.headers['x-request-id']).toBe((details as { requestId: string }).requestId);
  expect(logs.entries()).toContainEqual(
    expect.objectContaining({
      level: 50,
      requestId: response.headers['x-request-id'],
      err: expect.objectContaining({
        message: expect.stringContaining('chi tiết nội bộ') as string,
      }) as object,
    }),
  );
  expect(logs.text()).not.toContain(SECRET);
});

test('URIError do code của mình là lỗi 500 và có log', async () => {
  await request(app).get('/bug-uri').expect(500);
  expect(logs.text()).toContain('URIError');
});

test('ném giá trị không phải Error vẫn ra lỗi 500 đúng dạng', async () => {
  expect(errorOf(await request(app).get('/throws-string').expect(500)).code).toBe('INTERNAL_ERROR');
});

test('response đã gửi một phần thì ngắt kết nối, không treo', async () => {
  await expect(request(app).get('/half-sent')).rejects.toThrow();
});

test('đường dẫn không có', async () => {
  expect(errorOf(await request(app).get('/khong-co').expect(404)).code).toBe('NOT_FOUND');
});

test('mỗi request một dòng log, không ghi phần query, không tin mã tra cứu do người gọi gửi', async () => {
  const response = await request(app)
    .get(`/khong-co?token=${SECRET}`)
    .set('X-Request-Id', 'tu-khai')
    .expect(404);
  const entries = await vi.waitFor(() => {
    const found = logs.entries().filter(({ msg }) => msg === 'request');
    expect(found).toHaveLength(1);
    return found;
  });

  expect(entries[0]).toMatchObject({
    method: 'GET',
    path: '/khong-co',
    status: 404,
    durationMs: expect.any(Number) as number,
  });
  expect(logs.text()).not.toContain(SECRET);
  expect(response.headers['x-request-id']).toMatch(UUID);
});
