import { afterEach, describe, expect, test, vi } from 'vitest';
import { SessionStore, session } from '../src/services/session.ts';
import { adminData } from '../src/services/admin-request.ts';
import { ConnectionError } from '../src/services/connection-error.ts';
import { failure, fakeApi, ok, sessionOf } from './support/fake-api.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});
const REFRESH = 'POST /api/auth/refresh';
const ITEM = 'GET /api/admin/topics';
const unauthenticated = failure(401, 'UNAUTHENTICATED');
const credentials = { username: 'hieu', password: 'x' };

describe('phiên đăng nhập', () => {
  test('mở trang: có cookie thì vào thẳng, không có thì hỏi đăng nhập', async () => {
    fakeApi({ [REFRESH]: () => sessionOf('a') });
    const store = new SessionStore();
    await store.restore();
    expect(store.state.get()).toEqual({ status: 'signed-in', accessToken: 'a', username: 'hieu' });

    fakeApi({ [REFRESH]: () => unauthenticated });
    const visitor = new SessionStore();
    await visitor.restore();
    expect(visitor.state.get().status).toBe('signed-out');
  });

  test('máy chủ chưa thức dậy thì không coi là đã đăng xuất', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('mất mạng')));
    const store = new SessionStore();
    await store.restore();
    expect(store.state.get().status).toBe('unreachable');

    vi.stubGlobal('fetch', () => Promise.resolve(new Response('<h1>502</h1>', { status: 502 })));
    await store.restore();
    expect(store.state.get().status).toBe('unreachable');
  });

  test('đang dùng mà hết phiên thì là hết hạn, để giữ nguyên trang đang mở', async () => {
    fakeApi({ [REFRESH]: () => unauthenticated, 'POST /api/auth/login': () => sessionOf('a') });
    const store = new SessionStore();
    await store.signIn(credentials);
    await expect(store.refresh()).resolves.toBe(false);
    await store.refresh();
    expect(store.state.get().status).toBe('expired');
  });

  test('mất mạng lúc gia hạn thì vẫn là đang đăng nhập', async () => {
    fakeApi({ 'POST /api/auth/login': () => sessionOf('a') });
    const store = new SessionStore();
    await store.signIn(credentials);
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('mất mạng')));
    await expect(store.refresh()).rejects.toBeInstanceOf(ConnectionError);
    expect(store.state.get()).toEqual({ status: 'signed-in', accessToken: 'a', username: 'hieu' });
  });
});

test('đăng xuất trong lúc đang gia hạn: kết quả về muộn không mở lại phiên', async () => {
  let answer = (): void => undefined;
  const api = fakeApi({
    'POST /api/auth/login': () => sessionOf('a'),
    [REFRESH]: () =>
      new Promise((resolve) => {
        answer = () => {
          resolve(sessionOf('b'));
        };
      }),
    'POST /api/auth/logout': () => ({ status: 204 }),
  });
  const store = new SessionStore();
  await store.signIn(credentials);
  const refreshing = store.refresh();
  const signingOut = store.signOut();
  await vi.waitFor(() => {
    expect(api.sent(REFRESH)).toHaveLength(1);
  });
  // Phải hủy phiên mới nhất, nên chưa được gửi yêu cầu đăng xuất khi chưa gia hạn xong.
  expect(api.sent('POST /api/auth/logout')).toHaveLength(0);
  answer();
  await Promise.all([refreshing, signingOut]);
  expect(store.state.get()).toEqual({ status: 'signed-out', accessToken: null });
});

describe('gọi API quản trị', () => {
  test('token hết hạn: nhiều request cùng lúc chỉ gia hạn một lần, rồi đều thành công', async () => {
    let valid = 'cu';
    const api = fakeApi({
      'POST /api/auth/login': () => sessionOf('cu'),
      [REFRESH]: () => sessionOf((valid = 'moi')),
      [ITEM]: ({ token }) => (token === `Bearer ${valid}` ? ok(['x']) : unauthenticated),
    });
    await session.signIn(credentials);
    valid = 'moi';
    const load = () => adminData('GET', '/topics');
    expect(await Promise.all([load(), load(), load()])).toEqual([['x'], ['x'], ['x']]);
    expect(api.sent(REFRESH)).toHaveLength(1);
    expect(api.sent(ITEM)).toHaveLength(6);
  });

  test('gia hạn xong vẫn bị từ chối thì dừng, không lặp mãi', async () => {
    const api = fakeApi({ [REFRESH]: () => sessionOf('b'), [ITEM]: () => unauthenticated });
    await expect(adminData('GET', '/topics')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(api.sent(ITEM)).toHaveLength(2);
  });

  test('lỗi khác thì không gửi lại', async () => {
    const api = fakeApi({ [ITEM]: () => failure(409, 'TOPIC_NAME_TAKEN') });
    await expect(adminData('GET', '/topics')).rejects.toMatchObject({ code: 'TOPIC_NAME_TAKEN' });
    expect(api.calls).toHaveLength(1);
  });
});
