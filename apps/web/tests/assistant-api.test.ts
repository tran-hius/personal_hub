import type { AskAssistantInput, AssistantEvent } from '@personal-hub/shared';
import { afterEach, expect, test, vi } from 'vitest';
import { assistantApi } from '../src/services/assistant-api.ts';
import { session } from '../src/services/session.ts';

const INPUT: AskAssistantInput = {
  messages: [{ role: 'user', text: 'Chào' }],
  context: { page: 'other', openDraft: null },
  effort: null,
};
const stream = (body: string) =>
  new Response(body, { headers: { 'Content-Type': 'text/event-stream' } });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const line = (event: AssistantEvent) => `data: ${JSON.stringify(event)}\n\n`;

async function read(signal = new AbortController().signal): Promise<AssistantEvent[]> {
  const events: AssistantEvent[] = [];
  for await (const event of assistantApi.ask(INPUT, signal)) events.push(event);
  return events;
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('phiên vừa hết hạn thì tự gia hạn rồi mới hỏi, chủ trang không thấy gì', async () => {
  session.state.set({ status: 'signed-in', accessToken: 'cũ' });
  const expired = { error: { code: 'UNAUTHENTICATED', message: 'x', details: null } };
  const renewed = { data: { accessToken: 'mới', username: 'hieu', expiresInSeconds: 900 } };
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(json(401, expired))
    .mockResolvedValueOnce(json(200, renewed))
    .mockResolvedValueOnce(stream(line({ type: 'text', delta: 'Chào' }) + line({ type: 'done' })));
  vi.stubGlobal('fetch', fetchMock);
  expect(await read()).toEqual([{ type: 'text', delta: 'Chào' }, { type: 'done' }]);
  expect(fetchMock.mock.calls[2]?.[1]?.headers).toMatchObject({ Authorization: 'Bearer mới' });
});

const PROXIED = ['https://api.example.com/api/a', '/api/b'];
test.each([
  ['khác tên miền thì đi qua website', 'https://api.example.com', 'https://trang.vn', PROXIED],
  ['chỉ giống phần đuôi chữ', 'https://api.example.com', 'https://ample.com', PROXIED],
  ['khác giao thức', 'https://api.example.com', 'http://example.com', PROXIED],
  ['chưa biết địa chỉ website', 'https://api.example.com', undefined, PROXIED],
  [
    'nằm dưới tên miền website thì gọi thẳng',
    'https://api.example.com',
    'https://example.com',
    ['https://api.example.com/api/a', 'https://api.example.com/api/b'],
  ],
  ['lúc phát triển', undefined, undefined, ['/api/a', '/api/b']],
])('trợ lý luôn gọi thẳng API, còn việc khác thì tùy tên miền: %s', async (_, api, site, urls) => {
  vi.resetModules();
  vi.stubEnv('VITE_API_ORIGIN', api);
  vi.stubEnv('VITE_SITE_ORIGIN', site);
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(stream(line({ type: 'done' }))));
  vi.stubGlobal('fetch', fetchMock);
  const { openStream, send } = await import('../src/services/http.ts');
  await openStream('/a', { signal: new AbortController().signal });
  await send('GET', '/b').catch(() => null);
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(urls);
  // Thiếu nó thì trình duyệt không gửi cookie sang địa chỉ API, nên không đăng nhập được.
  expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({ credentials: 'include' });
});

test('luồng đứt giữa chừng thì báo lỗi, không coi là đã xong', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(stream(line({ type: 'text', delta: 'Nửa' }))));
  await expect(read()).rejects.toThrow("Can't reach the server");
});

test('máy chủ từ chối thì giữ nguyên lời báo của nó', async () => {
  const error = { code: 'ASSISTANT_NOT_CONFIGURED', message: 'Chưa có khóa', details: null };
  vi.stubGlobal('fetch', () => Promise.resolve(json(503, { error })));
  await expect(read()).rejects.toMatchObject({ code: 'ASSISTANT_NOT_CONFIGURED' });
});
