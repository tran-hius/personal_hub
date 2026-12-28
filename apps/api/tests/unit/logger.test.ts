import { expect, test } from 'vitest';
import { redact } from '../../src/utils/redact.ts';
import { captureLogs } from '../support/log-capture.ts';
import { cpuTimeOf } from '../support/cpu-time.ts';

const SECRET = 'bi-mat-123';

test.each([
  ['password', { password: SECRET }],
  ['lồng sâu', { a: { b: { c: { newPassword: SECRET } } } }],
  ['trong mảng', { users: [{ passwordHash: SECRET }] }],
  ['token', { accessToken: SECRET, refreshToken: SECRET, tokenHash: SECRET }],
  [
    'header',
    {
      headers: {
        Authorization: SECRET,
        cookie: SECRET,
        'set-cookie': [SECRET],
        'X-Cleanup-Key': SECRET,
      },
    },
  ],
  ['địa chỉ database', { mongodbUri: SECRET, MONGODB_URI: SECRET }],
  ['khóa dịch vụ', { apiSecret: SECRET, api_key: SECRET, signature: SECRET }],
])('che trường nhạy cảm: %s', (_name, fields) => {
  const logs = captureLogs();
  logs.logger.info(fields, 'thử');
  expect(logs.text()).toContain('thử');
  expect(logs.text()).not.toContain(SECRET);
});

test('giữ nguyên trường bình thường', () => {
  const logs = captureLogs();
  logs.logger.info(
    { articleId: 'a1', count: 0, at: new Date(0), empty: null, nested: { ok: true } },
    'xong',
  );
  expect(logs.entries()[0]).toMatchObject({
    msg: 'xong',
    articleId: 'a1',
    count: 0,
    at: '1970-01-01T00:00:00.000Z',
    empty: null,
    nested: { ok: true },
  });
});

test('lỗi: giữ tên, thông báo, stack, nguyên nhân; bỏ các trường kèm theo', () => {
  const logs = captureLogs();
  const error = Object.assign(new Error('hỏng', { cause: new Error('gốc') }), {
    body: `{"password":"${SECRET}"}`,
  });
  logs.logger.error({ err: error }, 'lỗi');

  expect(logs.text()).not.toContain(SECRET);
  expect(logs.entries()[0]).toMatchObject({
    err: { name: 'Error', message: 'hỏng', cause: { message: 'gốc' } },
  });
  expect(logs.text()).toContain('logger.test.ts');
});

test('che mật khẩu nằm trong địa chỉ database ở thông báo lỗi', () => {
  const logs = captureLogs();
  logs.logger.error(
    { err: new Error(`cannot connect mongodb+srv://hieu:${SECRET}@host/db`) },
    'lỗi',
  );
  expect(logs.text()).not.toContain(SECRET);
  expect(logs.text()).toContain('host/db');
});

test('đối tượng tham chiếu vòng không làm hỏng việc ghi log', () => {
  const logs = captureLogs();
  const loop: Record<string, unknown> = { name: 'a' };
  loop.self = loop;
  expect(() => logs.logger.info({ loop }, 'vòng')).not.toThrow();
  expect(logs.text()).toContain('vòng');
});

test.each([
  [
    'tên trường khác',
    { pwd: SECRET, passphrase: SECRET, credentials: SECRET, jwt: SECRET, privateKey: SECRET },
  ],
  ['Bearer nằm trong câu', { note: `gửi Authorization: Bearer ${SECRET}` }],
  ['token trên đường dẫn', { note: `https://a.vn/x?access_token=${SECRET}&b=1` }],
  ['dữ liệu nhị phân', { data: Buffer.from(SECRET) }],
])('che thêm: %s', (_name, fields) => {
  const logs = captureLogs();
  logs.logger.info(fields, 'thử');
  expect(logs.text()).not.toContain(SECRET);
  expect(logs.text()).not.toContain([...Buffer.from(SECRET)].join(','));
});

test('getter hoặc toJSON bị hỏng không làm mất dòng log', () => {
  const logs = captureLogs();
  const broken = {
    get value(): string {
      throw new Error('getter hỏng');
    },
  };
  logs.logger.info({ broken, ok: 1 }, 'vẫn ghi');
  expect(logs.entries()[0]).toMatchObject({ msg: 'vẫn ghi', ok: 1 });
});

test('lỗi gộp giữ đủ các lỗi con', () => {
  const logs = captureLogs();
  logs.logger.error(
    { err: new AggregateError([new Error('con 1'), new Error('con 2')], 'gộp') },
    'lỗi',
  );
  expect(logs.text()).toContain('con 1');
  expect(logs.text()).toContain('con 2');
});

test('chuỗi dài cố tình gây chậm vẫn được xử lý nhanh', () => {
  const long = {
    a: '://:'.repeat(16_000),
    b: 'Bearer '.repeat(10_000),
    c: 'token='.repeat(10_000),
  };
  expect(cpuTimeOf(() => redact(long))).toBeLessThan(500);
});
