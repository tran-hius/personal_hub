import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import type { AttemptPolicy } from '../../src/interfaces/auth-attempt-repository.ts';
import { hashToken } from '../../src/utils/random-token.ts';
import { ORIGIN, PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
let context: ReturnType<typeof createTestApp>;
let addresses = 0;

beforeEach(async () => {
  context = createTestApp({ clientIpHeader: 'cf-connecting-ip' });
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
});

const newAddress = () => `10.${++addresses >> 16}.${(addresses >> 8) & 255}.${addresses & 255}`;
const post = (path: string, { cookie = '', ip = newAddress() } = {}) =>
  request(context.app)
    .post(`/api/auth/${path}`)
    .set({ Origin: ORIGIN, Cookie: cookie, 'CF-Connecting-IP': ip });
const login = (password = PASSWORD, from: { cookie?: string; ip?: string } = {}) =>
  post('login', from).send({ username: USERNAME, password });
/** Mọi cookie máy chủ vừa đặt, gộp lại như trình duyệt gửi đi. */
const cookiesOf = (response: request.Response, name = '') =>
  ((response.headers['set-cookie'] as unknown as string[] | undefined) ?? [])
    .map((cookie) => cookie.split(';')[0] ?? '')
    .filter((cookie) => cookie.startsWith(name))
    .join('; ');
const deviceOf = (response: request.Response) => cookiesOf(response, 'known_device=');
/** Đặt bộ đếm chung như sau một trận dò mật khẩu, khỏi phải so mật khẩu thật 30 lần. */
const strangersAttack = async () => {
  const hour = 60 * MINUTE;
  const policy: AttemptPolicy = { limit: 30, windowMs: hour, blockMs: [hour] };
  for (let i = 0; i < policy.limit; i++)
    await context.repositories.authAttempts.reserve('login-strangers', context.now(), policy);
};

test('mã thiết bị nằm trong cookie an toàn 180 ngày, database chỉ có bản băm', async () => {
  const response = await login().expect(200);
  const cookie = (response.headers['set-cookie'] as unknown as string[]).find((text) =>
    text.startsWith('known_device='),
  );
  for (const attribute of [
    'HttpOnly',
    'Secure',
    'SameSite=Strict',
    'Path=/api/auth',
    'Max-Age=15552000',
  ])
    expect(cookie).toContain(attribute);
  const token = deviceOf(response).split('=')[1] ?? '';
  const { devices } = context.repositories.knownDevices;
  expect(devices.map(({ tokenHash }) => tokenHash)).toEqual([hashToken(token)]);
  expect(response.text + context.logs.text()).not.toContain(token);
});

test('đang bị dò mật khẩu từ 30 địa chỉ: máy lạ phải đợi, máy quen vẫn vào được', async () => {
  const cookie = deviceOf(await login());
  // Lượt đăng nhập đúng ở trên cũng là của một máy lạ, nên người lạ chỉ còn 29 lượt.
  for (let i = 0; i < 29; i++) await login('sai mat khau roi').expect(401);
  await login().expect(429);
  await login(PASSWORD, { cookie }).expect(200);
  context.advance(60 * MINUTE);
  await login().expect(200);
});

test('người lạ gọi dồn từ cùng một địa chỉ: máy quen vẫn đăng nhập và gia hạn được', async () => {
  const ip = '203.0.113.50';
  const signedIn = await login(PASSWORD, { ip });
  for (let i = 0; i < 40; i++) await post('refresh', { ip });
  for (let i = 0; i < 12; i++) await login('sai mat khau roi', { ip });
  await login(PASSWORD, { ip }).expect(429);
  await login(PASSWORD, { ip, cookie: deviceOf(signedIn) }).expect(200);
  await post('refresh', { ip, cookie: cookiesOf(signedIn) }).expect(200);
});

test('mã tự bịa không có bộ đếm riêng, nên đổi cookie liên tục không né được giới hạn', async () => {
  const ip = '203.0.113.51';
  const genuine = deviceOf(await login());
  const forged = (i: number) => (i % 2 ? `known_device=${'a'.repeat(43)}.${i}` : `${genuine}.${i}`);
  const statuses: number[] = [];
  for (let i = 0; i < 40; i++)
    statuses.push((await post('refresh', { ip, cookie: forged(i) })).status);
  expect(statuses.filter((status) => status !== 429)).toHaveLength(30);
});

test('chỉ nhớ 10 thiết bị dùng gần đây nhất', async () => {
  const first = deviceOf(await login());
  for (let i = 0; i < 10; i++) {
    context.advance(MINUTE);
    await login();
  }
  expect(context.repositories.knownDevices.devices).toHaveLength(10);
  await strangersAttack();
  await login(PASSWORD, { cookie: first }).expect(429);
});

test('mã thiết bị không thay được mật khẩu, và máy quen cũng chỉ được sai 5 lần', async () => {
  const cookie = deviceOf(await login());
  for (let i = 0; i < 5; i++) await login('sai mat khau roi', { cookie }).expect(401);
  await login(PASSWORD, { cookie }).expect(429);
  await post('refresh', { cookie }).expect(401);
  // Máy quen bị khóa riêng, không kéo theo ai.
  await login().expect(200);
});

test.each(['known_device=bia-dat', 'known_device=j:{"$ne":null}', 'known_device='])(
  'cookie %s là thiết bị lạ',
  async (cookie) => {
    await strangersAttack();
    await login(PASSWORD, { cookie }).expect(429);
  },
);

test('thiết bị đang đăng nhập từ trước được nhận mã ở lần gia hạn, không phải đăng nhập lại', async () => {
  const session = cookiesOf(await login(), 'refresh_token=');
  const cookie = deviceOf(await post('refresh', { cookie: session }).expect(200));
  await strangersAttack();
  await login(PASSWORD, { cookie }).expect(200);
});

test('dùng tiếp thì giữ mã cũ và gia hạn, 180 ngày không dùng thì thành máy lạ', async () => {
  const cookie = deviceOf(await login());
  context.advance(179 * DAY);
  expect(deviceOf(await login(PASSWORD, { cookie }))).toBe(cookie);
  context.advance(179 * DAY);
  await strangersAttack();
  await login(PASSWORD, { cookie }).expect(200);
  context.advance(180 * DAY);
  await strangersAttack();
  await login(PASSWORD, { cookie }).expect(429);
});

test('đặt lại mật khẩu: quên mọi thiết bị quen, và mở khóa đăng nhập', async () => {
  const cookie = deviceOf(await login());
  await strangersAttack();
  await context.services.accounts.resetPassword('mat khau moi tinh');
  expect(context.repositories.knownDevices.devices).toHaveLength(0);
  await login('mat khau moi tinh').expect(200);
  await strangersAttack();
  await login('mat khau moi tinh', { cookie }).expect(429);
});

test('đăng xuất thiết bị khác: mã cũ hết hiệu lực, máy đang dùng nhận mã mới khi gia hạn', async () => {
  const lost = deviceOf(await login());
  const signedIn = await login();
  const { accessToken } = (signedIn.body as { data: { accessToken: string } }).data;
  await request(context.app)
    .delete('/api/admin/sessions')
    .set('Authorization', `Bearer ${accessToken}`)
    .expect(204);
  const renewed = deviceOf(await post('refresh', { cookie: cookiesOf(signedIn) }).expect(200));
  await strangersAttack();
  await login(PASSWORD, { cookie: lost }).expect(429);
  await login(PASSWORD, { cookie: renewed }).expect(200);
});
