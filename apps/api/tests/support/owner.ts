import {
  dataOf,
  recoveryCodesSchema,
  sessionSchema,
  twoFactorSetupSchema,
} from '@personal-hub/shared';
import request, { type Response } from 'supertest';
import { codeAt } from '../../src/utils/totp.ts';
import { ORIGIN, PASSWORD, USERNAME, type createTestApp } from './test-app.ts';

type Context = ReturnType<typeof createTestApp>;
type Credentials = { password?: string; code?: string };
type From = { address?: string; cookie?: string };

/** Mã mà ứng dụng xác thực trên điện thoại đang hiện, theo đồng hồ giả. `offset` là lệch mấy khoảng 30 giây. */
export const codeOf = (context: Context, secret: string, offset = 0) =>
  codeAt(secret, Math.floor(context.now().getTime() / 30_000) + offset);

export const loginTo = (
  context: Context,
  { password = PASSWORD, code }: Credentials = {},
  { address = '10.0.0.1', cookie = '' }: From = {},
) =>
  request(context.app)
    .post('/api/auth/login')
    .set({ Origin: ORIGIN, 'CF-Connecting-IP': address, Cookie: cookie })
    .send({ username: USERNAME, password, ...(code !== undefined && { code }) });

export const cookiesOf = (response: Response) =>
  (response.get('Set-Cookie') ?? []).map((cookie) => cookie.split(';')[0]).join('; ');

/** Một thiết bị đã đăng nhập, gọi được các việc của tài khoản. */
export function deviceOf(context: Context, signedIn: Response) {
  const { accessToken } = dataOf(sessionSchema).parse(signedIn.body).data;
  const call = (method: 'get' | 'post' | 'delete', path: string, body?: object) => {
    const pending = request(context.app)
      [method](`/api/admin${path}`)
      .auth(accessToken, { type: 'bearer' });
    return body ? pending.send(body) : pending;
  };
  return {
    call,
    cookies: cookiesOf(signedIn),
    refresh: () =>
      request(context.app)
        .post('/api/auth/refresh')
        .set({ Origin: ORIGIN, Cookie: cookiesOf(signedIn) }),
    /** Bật 2 lớp rồi cho đồng hồ qua một phút, để mã vừa dùng không cản mã sau. */
    turnOn: async (password = PASSWORD) => {
      const setup = await call('post', '/account/two-factor/setup').expect(200);
      const { secret } = dataOf(twoFactorSetupSchema).parse(setup.body).data;
      const code = codeOf(context, secret);
      const response = await call('post', '/account/two-factor/enable', { password, secret, code });
      const { recoveryCodes } = dataOf(recoveryCodesSchema).parse(response.body).data;
      context.advance(60_000);
      return { secret, recoveryCodes, code };
    },
  };
}
