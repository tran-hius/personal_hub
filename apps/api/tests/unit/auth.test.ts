import { dataOf, errorResponseSchema, sessionSchema } from '@personal-hub/shared';
import { SignJWT, UnsecuredJWT } from 'jose';
import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { ORIGIN, PASSWORD, START, USERNAME, createTestApp } from '../support/test-app.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
let context: ReturnType<typeof createTestApp>;

beforeEach(async () => {
  context = createTestApp();
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
});

const post = (path: string, cookie?: string) => {
  const call = request(context.app).post(`/api/auth/${path}`).set('Origin', ORIGIN);
  return cookie === undefined ? call : call.set('Cookie', cookie);
};
const login = (password = PASSWORD, username = USERNAME) =>
  post('login').send({ username, password });
const cookieOf = (response: request.Response) =>
  (response.headers['set-cookie'] as unknown as string[])[0] ?? '';
const tokenCookieOf = (response: request.Response) => cookieOf(response).split(';')[0] ?? '';
const sessionOf = (response: request.Response) => dataOf(sessionSchema).parse(response.body).data;
const errorOf = (response: request.Response) => errorResponseSchema.parse(response.body).error;
const callAdmin = (authorization?: string) => {
  const call = request(context.app).get('/api/admin/chua-co');
  return authorization === undefined ? call : call.set('Authorization', authorization);
};

describe('đăng nhập', () => {
  test('trả phiên đúng hợp đồng, refresh token chỉ nằm trong cookie an toàn', async () => {
    const response = await login().expect(200);
    expect(sessionOf(response)).toMatchObject({ expiresInSeconds: 900, username: USERNAME });
    expect(response.headers['cache-control']).toBe('no-store');

    const cookie = cookieOf(response);
    for (const attribute of [
      'HttpOnly',
      'Secure',
      'SameSite=Strict',
      'Path=/api/auth',
      'Max-Age=604800',
    ]) {
      expect(cookie).toContain(attribute);
    }
    const [, token = ''] = tokenCookieOf(response).split('=');
    expect(response.text).not.toContain(token);
    expect(JSON.stringify(context.repositories.refreshTokens.tokens)).not.toContain(token);
  });

  test.each([
    ['sai mật khẩu', 'sai mat khau roi', USERNAME],
    ['sai tên', PASSWORD, 'nguoi-khac'],
  ])('%s: cùng một lỗi chung, không có cookie', async (_name, password, username) => {
    const response = await login(password, username).expect(401);
    expect(errorOf(response)).toMatchObject({ code: 'INVALID_CREDENTIALS', details: null });
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  test('tên có dấu gõ theo hai cách vẫn đăng nhập được', async () => {
    context = createTestApp();
    await context.services.accounts.create({ username: 'hi\u1ebfu', password: PASSWORD });
    await login(PASSWORD, 'hie\u0302\u0301u').expect(200);
  });

  test('chưa có tài khoản nào thì cũng là lỗi chung', async () => {
    context = createTestApp();
    expect(errorOf(await login().expect(401)).code).toBe('INVALID_CREDENTIALS');
  });

  test.each(['login', 'refresh', 'logout'])(
    '%s: từ chối khi gọi từ trang khác hoặc không rõ nguồn',
    async (path) => {
      for (const origin of ['https://ke-xau.vn', 'null', undefined]) {
        const call = request(context.app).post(`/api/auth/${path}`);
        const response = await (origin === undefined ? call : call.set('Origin', origin)).expect(
          403,
        );
        expect(errorOf(response).code).toBe('ORIGIN_NOT_ALLOWED');
      }
    },
  );
});

describe('sai mật khẩu nhiều lần', () => {
  const failFiveTimes = async () => {
    for (let i = 0; i < 5; i++) await login('sai mat khau roi').expect(401);
  };

  test('lần thứ 6 bị chặn dù đúng mật khẩu, 15 phút sau thử lại được', async () => {
    await failFiveTimes();
    const blocked = await login().expect(429);
    expect(errorOf(blocked)).toMatchObject({
      code: 'TOO_MANY_ATTEMPTS',
      details: { retryAfterSeconds: 900 },
    });
    expect(blocked.headers['retry-after']).toBe('900');

    context.advance(15 * MINUTE);
    await login().expect(200);
  });

  test('đăng nhập đúng thì số đếm về 0', async () => {
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 4; i++) await login('sai mat khau roi').expect(401);
      await login().expect(200);
      context.advance(MINUTE); // qua giới hạn 10 lần đăng nhập mỗi phút
    }
  });

  test('người ở mạng khác không bị khóa theo, và không tự khai địa chỉ được', async () => {
    context = createTestApp({ trustProxyHops: 1 });
    await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
    const from = (forwarded: string, password: string) =>
      login(password).set('X-Forwarded-For', forwarded);

    for (let i = 0; i < 5; i++)
      await from(`10.0.0.${i}, 203.0.113.1`, 'sai mat khau roi').expect(401);
    await from('10.0.0.99, 203.0.113.1', PASSWORD).expect(429);
    await from('203.0.113.2', PASSWORD).expect(200);
  });
});

describe('gia hạn phiên', () => {
  test('đổi được cặp token mới, giữ tên người dùng', async () => {
    const first = await login();
    context.advance(20 * MINUTE);
    const second = await post('refresh', tokenCookieOf(first)).expect(200);
    expect(sessionOf(second).username).toBe(USERNAME);
    expect(tokenCookieOf(second)).not.toBe(tokenCookieOf(first));
    await callAdmin(`Bearer ${sessionOf(second).accessToken}`).expect(404);
  });

  test('mất mạng đúng lúc gia hạn rồi thử lại trong 30 giây: không bị đăng xuất', async () => {
    const cookie = tokenCookieOf(await login());
    await post('refresh', cookie).expect(200); // trình duyệt không nhận được cookie mới
    context.advance(30_000);
    const retried = await post('refresh', cookie).expect(200);
    await post('refresh', tokenCookieOf(retried)).expect(200);
  });

  test('dùng lại token cũ sau 30 giây: hủy cả chuỗi phiên, kể cả token mới nhất', async () => {
    const cookie = tokenCookieOf(await login());
    const latest = tokenCookieOf(await post('refresh', cookie).expect(200));
    context.advance(30_001);
    expect(errorOf(await post('refresh', cookie).expect(401)).code).toBe('UNAUTHENTICATED');
    await post('refresh', latest).expect(401);
  });

  test('phiên ở thiết bị khác không bị hủy theo', async () => {
    const [stolen, other] = [tokenCookieOf(await login()), tokenCookieOf(await login())];
    await post('refresh', stolen).expect(200);
    context.advance(MINUTE);
    await post('refresh', stolen).expect(401);
    await post('refresh', other).expect(200);
  });

  test('hai tab gia hạn cùng lúc đều được, và cùng một chuỗi phiên', async () => {
    const cookie = tokenCookieOf(await login());
    const responses = await Promise.all([post('refresh', cookie), post('refresh', cookie)]);
    expect(responses.map(({ status }) => status)).toEqual([200, 200]);
    expect(
      new Set(context.repositories.refreshTokens.tokens.map(({ familyId }) => familyId)).size,
    ).toBe(1);
  });

  test('7 ngày tính từ lần gia hạn gần nhất', async () => {
    const first = tokenCookieOf(await login());
    context.advance(6 * DAY);
    const second = tokenCookieOf(await post('refresh', first).expect(200));
    context.advance(6 * DAY);
    const third = tokenCookieOf(await post('refresh', second).expect(200));
    context.advance(7 * DAY);
    await post('refresh', third).expect(401);
  });

  test.each([undefined, 'refresh_token=', 'refresh_token=bia-dat', 'refresh_token=j:{"$ne":null}'])(
    'cookie %s: chưa đăng nhập',
    async (cookie) => {
      expect(errorOf(await post('refresh', cookie).expect(401)).code).toBe('UNAUTHENTICATED');
    },
  );
});

describe('đăng xuất', () => {
  test('refresh token cũ không dùng được nữa, kể cả trong 30 giây, và cookie bị xóa', async () => {
    const old = tokenCookieOf(await login());
    const current = tokenCookieOf(await post('refresh', old));
    const response = await post('logout', current).expect(204);
    expect(cookieOf(response)).toMatch(
      /refresh_token=;.*Path=\/api\/auth.*Expires=Thu, 01 Jan 1970/,
    );
    await post('refresh', current).expect(401);
    await post('refresh', old).expect(401);
  });

  test('gửi token đã thay từ lâu: hủy chuỗi phiên và ghi là dấu hiệu lộ token, không phải chủ trang đăng xuất', async () => {
    const old = tokenCookieOf(await login());
    const current = tokenCookieOf(await post('refresh', old));
    context.advance(MINUTE);
    await post('logout', old).expect(204);
    await post('refresh', current).expect(401);
    expect(context.repositories.auditLogs.entries.at(-1)).toMatchObject({
      action: 'session_reuse',
      actor: 'unknown',
    });
  });

  test('không có phiên cũng trả 204', async () => {
    await post('logout').expect(204);
    await post('logout', 'refresh_token=bia-dat').expect(204);
  });
});

test('đang đăng nhập đúng lúc mật khẩu bị đặt lại: phiên theo mật khẩu cũ không được mở', async () => {
  const { accounts } = context.services;
  const { admins } = context.repositories;
  const find = admins.find;
  let isReset = false;
  admins.find = async () => {
    const admin = await find();
    if (!isReset) {
      isReset = true; // chen vào giữa lúc đọc mật khẩu cũ và lúc mở phiên
      await accounts.resetPassword('mat khau moi tinh');
    }
    return admin;
  };
  expect(errorOf(await login().expect(401)).code).toBe('INVALID_CREDENTIALS');
});

test('đặt lại mật khẩu: mọi phiên cũ hết hiệu lực, chỉ mật khẩu mới dùng được', async () => {
  const cookie = tokenCookieOf(await login());
  expect(await context.services.accounts.resetPassword('mat khau moi tinh')).toBe(true);
  await post('refresh', cookie).expect(401);
  await login().expect(401);
  await login('mat khau moi tinh').expect(200);
});

/**
 * Giữ kết nối mở như trình duyệt. Mặc định supertest xin đóng ngay sau mỗi request, nên API trả lời
 * xong là đóng khi body còn đang gửi, và trên Windows câu trả lời có thể mất vì ECONNRESET.
 */
const postLarge = (path: string, origin = ORIGIN) =>
  request(context.app)
    .post(path)
    .set({ Origin: origin, Connection: 'keep-alive' })
    .send({ a: 'x'.repeat(2 * 1024 * 1024) });

describe('API quản trị', () => {
  const secret = new TextEncoder().encode('s'.repeat(64));
  const claims = () =>
    new SignJWT()
      .setSubject('owner')
      .setIssuer('personal-hub')
      .setAudience('admin')
      .setIssuedAt(START)
      .setExpirationTime(new Date(START.getTime() + 15 * MINUTE));

  test('token hợp lệ thì đi qua', async () => {
    const { accessToken } = sessionOf(await login());
    expect(errorOf(await callAdmin(`Bearer ${accessToken}`).expect(404)).code).toBe('NOT_FOUND');
    context.advance(15 * MINUTE - 1_000);
    await callAdmin(`Bearer ${accessToken}`).expect(404);
  });

  test('token hết hạn sau đúng 15 phút', async () => {
    const { accessToken } = sessionOf(await login());
    context.advance(15 * MINUTE);
    await callAdmin(`Bearer ${accessToken}`).expect(401);
  });

  test('không có token, sai dạng, hoặc dùng refresh token', async () => {
    const [, refreshToken = ''] = tokenCookieOf(await login()).split('=');
    for (const value of [
      undefined,
      '',
      'Bearer',
      'Bearer ',
      'Basic abc',
      `Bearer ${refreshToken}`,
    ]) {
      expect(errorOf(await callAdmin(value).expect(401)).code).toBe('UNAUTHENTICATED');
    }
  });

  test('token tự chế: khác khóa, không chữ ký, thuật toán khác, khác người nhận, không có hạn', async () => {
    const forged = [
      await claims()
        .setProtectedHeader({ alg: 'HS256' })
        .sign(new TextEncoder().encode('k'.repeat(64))),
      new UnsecuredJWT({ sub: 'owner' })
        .setIssuer('personal-hub')
        .setAudience('admin')
        .setExpirationTime('1y')
        .encode(),
      await claims().setProtectedHeader({ alg: 'HS512' }).sign(secret),
      await claims().setAudience('khac').setProtectedHeader({ alg: 'HS256' }).sign(secret),
      await claims().setIssuer('khac').setProtectedHeader({ alg: 'HS256' }).sign(secret),
      await claims().setSubject('khac').setProtectedHeader({ alg: 'HS256' }).sign(secret),
      await new SignJWT()
        .setSubject('owner')
        .setIssuer('personal-hub')
        .setAudience('admin')
        .setProtectedHeader({ alg: 'HS256' })
        .sign(secret),
    ];
    for (const token of forged) await callAdmin(`Bearer ${token}`).expect(401);
    await callAdmin(
      `Bearer ${await claims().setProtectedHeader({ alg: 'HS256' }).sign(secret)}`,
    ).expect(404);
  });

  test('chưa đăng nhập thì body không được đọc, nên gửi file lớn cũng chỉ nhận 401', async () => {
    await postLarge('/api/admin/articles').expect(401);
  });
});

describe('giới hạn số lần gọi', () => {
  const call = (method: 'get' | 'post', path: string, ip: string) =>
    request(context.app)[method](path).set({ Origin: ORIGIN, 'X-Forwarded-For': ip });

  beforeEach(() => {
    context = createTestApp({ trustProxyHops: 1 });
  });

  test.each([
    ['get', '/api/health', 120],
    ['get', '/api/public/site', 120],
    ['get', '/api/public/articles', 60],
    ['get', '/api/public/snapshot', 10],
    ['post', '/api/auth/login', 10],
    ['post', '/api/auth/refresh', 30],
    ['post', '/api/auth/logout', 30],
    ['get', '/api/admin/articles', 300],
    ['post', '/api/admin/media/signature', 30],
  ] as const)('%s %s: đúng %i lần mỗi phút cho mỗi địa chỉ mạng', async (method, path, limit) => {
    for (let i = 0; i < limit; i++) {
      expect((await call(method, path, '203.0.113.1')).status).not.toBe(429);
    }
    const response = await call(method, path, '203.0.113.1').expect(429);
    const { code, details } = errorOf(response);
    expect(code).toBe('RATE_LIMITED');
    expect(response.headers['retry-after']).toBe(
      String((details as { retryAfterSeconds: number }).retryAfterSeconds),
    );

    expect((await call(method, path, '203.0.113.2')).status).not.toBe(429);
    context.advance(MINUTE);
    expect((await call(method, path, '203.0.113.1')).status).not.toBe(429);
  });

  test('trần chung: nhiều địa chỉ cộng lại quá 600 lần thì ai cũng phải đợi, trừ phần khác', async () => {
    // Lượt bị chặn của một địa chỉ không được tính, nên gọi dồn từ một nơi không làm đầy trần.
    for (let i = 0; i < 200; i++) await call('get', '/api/public/articles', '203.0.113.1');
    for (let i = 60; i < 600; i++) {
      const ip = `198.51.100.${i % 250}`;
      expect((await call('get', '/api/public/articles', ip)).status).toBe(200);
    }
    await call('get', '/api/public/articles', '192.0.2.1').expect(429);
    await call('get', '/api/public/snapshot', '192.0.2.1').expect(200);
    context.advance(MINUTE);
    await call('get', '/api/public/articles', '192.0.2.1').expect(200);
  });

  test('trang lạ không dùng hết được lượt của chủ trang', async () => {
    for (let i = 0; i < 20; i++) {
      await call('post', '/api/auth/login', '203.0.113.1')
        .set('Origin', 'https://ke-xau.vn')
        .expect(403);
    }
    expect((await call('post', '/api/auth/login', '203.0.113.1')).status).not.toBe(429);
  });
});

test('không đọc body khi chưa qua được các bước chặn', async () => {
  await postLarge('/api/khong-co').expect(404);
  await postLarge('/api/auth/login', 'https://ke-xau.vn').expect(403);
  await postLarge('/api/auth/login').expect(413);
});

describe('nhật ký', () => {
  test('ghi đủ sự kiện đăng nhập, không chứa mật khẩu hay token ở nhật ký lẫn log', async () => {
    await login('sai mat khau roi');
    const first = await login();
    const second = await post('refresh', tokenCookieOf(first));
    context.advance(MINUTE);
    await post('refresh', tokenCookieOf(first)).expect(401);
    await post('logout', tokenCookieOf(await login())).expect(204);
    await context.services.accounts.resetPassword('mat khau moi tinh');

    const { entries } = context.repositories.auditLogs;
    expect(entries.map(({ action, actor, result }) => `${action} ${actor} ${result}`)).toEqual([
      'account_create owner success',
      'login unknown failure',
      'login owner success',
      'session_reuse unknown failure',
      'login owner success',
      'logout owner success',
      'password_reset owner success',
    ]);

    const written = JSON.stringify(entries) + context.logs.text();
    const secrets = [first, second].flatMap((response) => [
      sessionOf(response).accessToken,
      tokenCookieOf(response).split('=')[1] ?? '',
    ]);
    for (const secret of [PASSWORD, 'sai mat khau roi', 'mat khau moi tinh', ...secrets]) {
      expect(written).not.toContain(secret);
    }
  });
});

test('đăng nhập sai dồn dập từ nhiều mạng chỉ ghi tối đa 20 dòng nhật ký mỗi giờ', async () => {
  context = createTestApp({ trustProxyHops: 1 });
  const fail = (i: number) =>
    login('sai mat khau roi').set('X-Forwarded-For', `203.0.113.${i}`).expect(401);
  for (let i = 0; i < 25; i++) await fail(i);
  expect(context.repositories.auditLogs.entries).toHaveLength(20);
  context.advance(60 * MINUTE);
  await fail(100);
  expect(context.repositories.auditLogs.entries).toHaveLength(21);
});

test('API có header bảo mật', async () => {
  const { headers } = await request(context.app).get('/api/health');
  expect(headers).toMatchObject({
    'x-content-type-options': 'nosniff',
    'strict-transport-security': expect.any(String) as string,
  });
  expect(headers['content-security-policy']).toContain("default-src 'self'");
});
