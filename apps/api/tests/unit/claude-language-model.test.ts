import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, test } from 'vitest';
import { z } from 'zod';
import type { ModelChunk, ModelRequest } from '../../src/interfaces/language-model.ts';
import { toClaudeError } from '../../src/repositories/claude-language-model.ts';
import { ClaudeProvider } from '../../src/repositories/claude-provider.ts';

const API_KEY = 'sk-ant-api03-khoa-bi-mat-de-test';
let server: Server | undefined;
afterEach(() => server?.close());

type Received = {
  url: string | undefined;
  headers: NodeJS.Dict<string | string[]>;
  body: Record<string, unknown> | null;
};

/** Máy chủ giả trả lời theo đúng dạng của Claude API: sự kiện có tên khi `body` là một mảng. */
async function serve(status: number, body: unknown) {
  const received: Received[] = [];
  server = createServer((req, res) => {
    let text = '';
    req.on('data', (part: Buffer) => (text += part.toString()));
    req.on('end', () => {
      const parsed = text === '' ? null : (JSON.parse(text) as Record<string, unknown>);
      received.push({ url: req.url, headers: req.headers, body: parsed });
      res.writeHead(status);
      const events = body as { type: string }[];
      res.end(
        Array.isArray(body)
          ? events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('')
          : JSON.stringify(body),
      );
    });
  }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server?.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  const provider = new ClaudeProvider(`http://127.0.0.1:${port}/v1`);
  return { received, provider, model: provider.open({ apiKey: API_KEY, model: 'claude-thu' }) };
}

const start = (index: number, block: object) => ({
  type: 'content_block_start',
  index,
  content_block: block,
});
const delta = (index: number, change: object) => ({
  type: 'content_block_delta',
  index,
  delta: change,
});
const stop = (reason: string) => ({ type: 'message_delta', delta: { stop_reason: reason } });

const REQUEST: ModelRequest = {
  instructions: 'Lời dặn',
  effort: null,
  turns: [
    { role: 'user', text: 'Ngữ cảnh' },
    { role: 'user', text: 'Chào' },
  ],
  tools: [{ name: 'tim', description: 'Tìm', input: z.strictObject({ query: z.string() }) }],
};
async function run(
  model: ReturnType<ClaudeProvider['open']>,
  request = REQUEST,
): Promise<ModelChunk[]> {
  const chunks: ModelChunk[] = [];
  for await (const chunk of model.reply(request, new AbortController().signal)) chunks.push(chunk);
  return chunks;
}

test('gửi đúng dạng, khóa chỉ nằm trong header, chữ về từng phần, bỏ qua sự kiện lạ', async () => {
  const { model, received } = await serve(200, [
    { type: 'message_start', message: {} },
    { type: 'ping' },
    { type: 'su_kien_moi', gi_do: 1 },
    start(0, { type: 'thinking', thinking: '', signature: '' }),
    delta(0, { type: 'thinking_delta', thinking: 'nghĩ thầm' }),
    start(1, { type: 'text', text: '' }),
    delta(1, { type: 'text_delta', text: 'Xin ' }),
    delta(1, { type: 'text_delta', text: 'chào' }),
    stop('end_turn'),
    { type: 'message_stop' },
  ]);
  const chunks = await run(model);
  expect(chunks.map((chunk) => (chunk.type === 'text' ? chunk.text : chunk.calls))).toEqual([
    'Xin ',
    'chào',
    [],
  ]);
  const [request] = received;
  expect(request?.url).toBe('/v1/messages');
  expect(request?.headers).toMatchObject({
    'x-api-key': API_KEY,
    'anthropic-version': '2026-10-21',
  });
  const cached = { cache_control: { type: 'ephemeral' } };
  expect(request?.body).toMatchObject({
    model: 'claude-thu',
    stream: true,
    system: [{ type: 'text', text: 'Lời dặn', ...cached }],
    messages: [
      { role: 'user', content: [{ type: 'text', text: 'Ngữ cảnh' }] },
      { role: 'user', content: [{ type: 'text', text: 'Chào', ...cached }] },
    ],
    tools: [
      {
        name: 'tim',
        description: 'Tìm',
        input_schema: {
          type: 'object',
          properties: { query: { type: 'string' } },
          required: ['query'],
        },
      },
    ],
  });
});

test('gửi lại nguyên khối suy nghĩ kèm chữ ký, rồi tới kết quả công cụ', async () => {
  const { model, received } = await serve(200, [
    start(0, { type: 'thinking', thinking: '', signature: '' }),
    delta(0, { type: 'thinking_delta', thinking: '' }),
    delta(0, { type: 'signature_delta', signature: 'chữ ký' }),
    start(1, { type: 'redacted_thinking', data: 'kín' }),
    start(2, { type: 'text', text: '' }),
    start(3, { type: 'tool_use', id: 'toolu_1', name: 'tim', input: {} }),
    delta(3, { type: 'input_json_delta', partial_json: '{"query": ' }),
    delta(3, { type: 'input_json_delta', partial_json: '"ai"}' }),
    start(4, { type: 'tool_use', id: 'toolu_2', name: 'xem', input: {} }),
    stop('tool_use'),
  ]);
  const finished = (await run(model)).at(-1);
  if (finished?.type !== 'finished') return expect.unreachable();
  expect(finished.calls).toEqual([
    { id: 'toolu_1', name: 'tim', input: { query: 'ai' } },
    { id: 'toolu_2', name: 'xem', input: {} },
  ]);
  const results = finished.calls.map((call, index) => ({
    call,
    output: index === 0 ? { items: [] } : { error: 'không được' },
  }));
  await run(model, {
    ...REQUEST,
    turns: [...REQUEST.turns, { role: 'model', raw: finished.raw }, { role: 'tools', results }],
  });
  expect((received[1]?.body?.messages as unknown[]).slice(2)).toEqual([
    {
      role: 'assistant',
      content: [
        { type: 'thinking', thinking: '', signature: 'chữ ký' },
        { type: 'redacted_thinking', data: 'kín' },
        { type: 'tool_use', id: 'toolu_1', name: 'tim', input: { query: 'ai' } },
        { type: 'tool_use', id: 'toolu_2', name: 'xem', input: {} },
      ],
    },
    {
      role: 'user',
      content: [
        { type: 'tool_result', tool_use_id: 'toolu_1', content: '{"items":[]}' },
        {
          type: 'tool_result',
          tool_use_id: 'toolu_2',
          content: '{"error":"không được"}',
          is_error: true,
          cache_control: { type: 'ephemeral' },
        },
      ],
    },
  ]);
});

const errorBody = (type: string, message = 'x') => ({ type: 'error', error: { type, message } });
test.each([
  [401, errorBody('authentication_error'), 'key'],
  [402, errorBody('billing_error'), 'billing'],
  [
    400,
    errorBody('invalid_request_error', 'You have reached your specified API usage limits'),
    'billing',
  ],
  [400, errorBody('invalid_request_error', 'messages: sai'), 'unavailable'],
  [404, errorBody('not_found_error'), 'model'],
  [429, errorBody('rate_limit_error'), 'quota'],
  [500, errorBody('api_error'), 'unavailable'],
  [502, 'không phải JSON của Claude', 'unavailable'],
])('HTTP %i thành lý do đúng: mẫu %#', async (status, body, reason) => {
  const { model } = await serve(status, body);
  const error = await run(model).then(
    () => new Error('không báo lỗi'),
    (cause: unknown) => cause as Error,
  );
  expect(error).toMatchObject({ reason });
  expect(JSON.stringify(error) + error.message + (error.stack ?? '')).not.toContain(API_KEY);
});

test.each([
  [[errorBody('overloaded_error')], 'busy'],
  [[stop('refusal')], 'blocked'],
  [[stop('max_tokens')], 'too_long'],
  [[start(0, { type: 'text', text: '' })], 'unavailable'],
])('dừng giữa chừng thì không coi là trả lời xong: mẫu %#', async (events, reason) => {
  const { model } = await serve(200, events);
  await expect(run(model)).rejects.toMatchObject({ reason });
});

test('Claude quá tải là đang bận', () => {
  const { reason } = toClaudeError(JSON.stringify(errorBody('overloaded_error')));
  expect(reason).toBe('busy');
});

test('danh sách model, và khóa sai thì báo là khóa sai', async () => {
  const good = await serve(200, {
    data: [
      {
        id: 'claude-haiku-5-5',
        display_name: 'Claude Haiku 5.5',
        type: 'model',
        capabilities: {
          thinking: { supported: true },
          effort: {
            supported: true,
            low: { supported: true },
            high: { supported: true },
            xhigh: null,
            max: { supported: false },
          },
        },
      },
      { id: 'claude-cu', display_name: 'Claude cũ', type: 'model', capabilities: null },
    ],
    has_more: false,
  });
  expect(await good.provider.listModels(API_KEY)).toEqual([
    { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', efforts: ['low', 'high'] },
    { id: 'claude-cu', name: 'Claude cũ', efforts: [] },
  ]);
  expect(good.received[0]).toMatchObject({
    url: '/v1/models?limit=100',
    headers: { 'x-api-key': API_KEY },
  });
  server?.close();
  const bad = await serve(401, errorBody('authentication_error'));
  await expect(bad.provider.listModels(API_KEY)).rejects.toMatchObject({ reason: 'key' });
});

test('mức suy nghĩ nằm trong output_config, mức cao nhất được viết dài hơn', async () => {
  const { model, received } = await serve(200, [stop('end_turn')]);
  await run(model);
  await run(model, { ...REQUEST, effort: 'high' });
  await run(model, { ...REQUEST, effort: 'max' });
  expect(received.map(({ body }) => [body?.output_config, body?.max_tokens])).toEqual([
    [undefined, 32_000],
    [{ effort: 'high' }, 32_000],
    [{ effort: 'max' }, 64_000],
  ]);
});
