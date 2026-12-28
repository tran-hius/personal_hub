import request from 'supertest';
import { expect, test } from 'vitest';
import { createTestApp } from '../support/test-app.ts';

const LIMIT = 10; // giới hạn của /api/public/snapshot
/** Gọi `total` lần, trả về số lần được trả lời. */
async function answered(
  app: ReturnType<typeof createTestApp>['app'],
  total: number,
  headersOf: (index: number) => Record<string, string>,
): Promise<number> {
  let count = 0;
  for (let index = 0; index < total; index++) {
    const { status } = await request(app).get('/api/public/snapshot').set(headersOf(index));
    if (status === 200) count++;
  }
  return count;
}
const behindCloudflare = () =>
  createTestApp({ clientIpHeader: 'cf-connecting-ip', trustProxyHops: 1 }).app;

test('một người chỉ có một bộ đếm, dù đi qua máy trung gian nào hay tự ghi X-Forwarded-For', async () => {
  const headersOf = (index: number) => ({
    'CF-Connecting-IP': '203.0.113.9',
    'X-Forwarded-For': `10.0.0.${index}, 172.16.0.${index}`,
  });
  expect(await answered(behindCloudflare(), 3 * LIMIT, headersOf)).toBe(LIMIT);
});

test('hai người có hai bộ đếm riêng, dù cùng đi qua một máy trung gian', async () => {
  const headersOf = (index: number) => ({
    'CF-Connecting-IP': `203.0.113.${index % 2}`,
    'X-Forwarded-For': '172.16.0.1',
  });
  expect(await answered(behindCloudflare(), 4 * LIMIT, headersOf)).toBe(2 * LIMIT);
});

test('IPv6 cùng một mạng /64 là một người', async () => {
  const headersOf = (index: number) => ({ 'CF-Connecting-IP': `2001:db8:1:2::${index}` });
  expect(await answered(behindCloudflare(), 2 * LIMIT, headersOf)).toBe(LIMIT);
});

test.each([
  ['thiếu', () => ({})],
  [
    'là chữ rác',
    (index: number) => ({
      'CF-Connecting-IP': `rác-${index}`.normalize('NFD').replace(/[^\w-]/g, ''),
    }),
  ],
  ['có hai địa chỉ', (index: number) => ({ 'CF-Connecting-IP': `1.1.1.${index}, 2.2.2.2` })],
])('header %s: đếm chung một chỗ, không được bỏ qua giới hạn', async (_name, headersOf) => {
  const forwarded = (index: number) => ({
    ...headersOf(index),
    'X-Forwarded-For': `9.9.9.${index}`,
  });
  expect(await answered(behindCloudflare(), 2 * LIMIT, forwarded)).toBe(LIMIT);
});

test('chưa đặt header thì không tin CF-Connecting-IP do người gọi tự ghi', async () => {
  const { app } = createTestApp({ trustProxyHops: 1 });
  const headersOf = (index: number) => ({
    'CF-Connecting-IP': `1.1.1.${index}`,
    'X-Forwarded-For': '203.0.113.9',
  });
  expect(await answered(app, 2 * LIMIT, headersOf)).toBe(LIMIT);
});
