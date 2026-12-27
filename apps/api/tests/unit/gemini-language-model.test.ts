import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, test } from 'vitest';
import { z } from 'zod';
import type { ModelChunk, ModelRequest } from '../../src/interfaces/language-model.ts';
import { GeminiLanguageModel, reasonOf } from '../../src/repositories/gemini-language-model.ts';
import { GeminiProvider } from '../../src/repositories/gemini-provider.ts';

const API_KEY = 'khoa-bi-mat-de-test-123456';
let server: Server | undefined;
afterEach(() => server?.close());

type Received = { url: string; key: string | undefined; body: Record<string, unknown> };

/** Máy chủ giả trả lời theo đúng dạng SSE của Gemini. */
async function serve(status: number, chunks: unknown[]) {
  const received: Received[] = [];
  server = createServer((req, res) => {
    let body = '';
    req.on('data', (part: Buffer) => (body += part.toString()));
    req.on('end', () => {
      received.push({
        url: req.url ?? '',
        key: req.headers['x-goog-api-key'] as string | undefined,
        body: JSON.parse(body) as Record<string, unknown>,
      });
      res.writeHead(status, { 'Content-Type': 'text/event-stream' });
      res.end(chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\r\n\r\n`).join(''));
    });
  }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server?.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}/v1beta`;
  return { received, model: new GeminiLanguageModel({ apiKey: API_KEY, model: 'thu', baseUrl }) };
}

const REQUEST: ModelRequest = {
  instructions: 'Lời dặn',
  effort: 'low',
  turns: [{ role: 'user', text: 'Chào' }],
  tools: [
    {
      name: 'tim',
      description: 'Tìm',
      input: z.strictObject({ query: z.string().max(9), days: z.string().optional() }),
    },
  ],
};
async function run(model: GeminiLanguageModel, request = REQUEST): Promise<ModelChunk[]> {
  const chunks: ModelChunk[] = [];
  for await (const chunk of model.reply(request, new AbortController().signal)) chunks.push(chunk);
  return chunks;
}
const candidate = (parts: unknown[], finishReason?: string) => ({
  candidates: [{ content: { role: 'model', parts }, ...(finishReason && { finishReason }) }],
});

test('gửi đúng dạng, khóa chỉ nằm trong header, và trả chữ về từng phần', async () => {
  const { model, received } = await serve(200, [
    candidate([{ text: 'nghĩ thầm', thought: true }, { text: 'Xin ' }]),
    candidate([{ text: 'chào' }]),
    candidate([{ text: '', thoughtSignature: 'cuối' }], 'STOP'),
  ]);
  const chunks = await run(model);
  expect(chunks.map((chunk) => (chunk.type === 'text' ? chunk.text : '|'))).toEqual([
    'Xin ',
    'chào',
    '|',
  ]);
  expect(received[0]).toMatchObject({
    url: '/v1beta/models/thu:streamGenerateContent?alt=sse',
    key: API_KEY,
    body: {
      systemInstruction: { parts: [{ text: 'Lời dặn' }] },
      contents: [{ role: 'user', parts: [{ text: 'Chào' }] }],
    },
  });
  expect(received[0]?.body.tools).toEqual([
    {
      functionDeclarations: [
        {
          name: 'tim',
          description: 'Tìm',
          parameters: {
            type: 'object',
            properties: { query: { type: 'string', maxLength: 9 }, days: { type: 'string' } },
            required: ['query'],
          },
        },
      ],
    },
  ]);
});

test('gửi lại nguyên phần gọi công cụ kèm chữ ký, rồi tới kết quả', async () => {
  const call = { functionCall: { name: 'tim', args: { query: 'ai' } }, thoughtSignature: 'chữ ký' };
  const { model, received } = await serve(200, [candidate([call], 'STOP')]);
  const finished = (await run(model)).at(-1);
  if (finished?.type !== 'finished') return expect.unreachable();
  expect(finished.calls).toEqual([{ id: 'call-0', name: 'tim', input: { query: 'ai' } }]);

  const [toolCall] = finished.calls;
  if (!toolCall) return expect.unreachable();
  await run(model, {
    ...REQUEST,
    turns: [
      ...REQUEST.turns,
      { role: 'model', raw: finished.raw },
      { role: 'tools', results: [{ call: toolCall, output: { items: [] } }] },
    ],
  });
  expect(received[1]?.body.contents).toEqual([
    { role: 'user', parts: [{ text: 'Chào' }] },
    { role: 'model', parts: [call] },
    {
      role: 'user',
      parts: [{ functionResponse: { id: 'call-0', name: 'tim', response: { items: [] } } }],
    },
  ]);
});

test('công cụ không có tham số thì Gemini có thể bỏ hẳn phần đó', async () => {
  const { model } = await serve(200, [candidate([{ functionCall: { name: 'tim' } }], 'STOP')]);
  expect((await run(model)).at(-1)).toMatchObject({ calls: [{ name: 'tim', input: {} }] });
});

test.each([
  [429, {}, 'quota'],
  [429, { error: { message: 'free_tier_requests, limit: 20, model: x' } }, 'quota'],
  [429, { error: { message: 'free_tier_requests, limit: 0, model: gemini-4-neon' } }, 'not_free'],
  [429, { error: { message: 'free_tier_requests, limit: 0\nPlease retry' } }, 'not_free'],
  [
    429,
    { error: { details: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] } },
    'daily_quota',
  ],
  [
    429,
    { error: { details: [{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }] } },
    'quota',
  ],
  [404, {}, 'model'],
  [403, {}, 'key'],
  [400, { error: { details: [{ reason: 'API_KEY_INVALID' }] } }, 'key'],
  [500, {}, 'unavailable'],
])('HTTP %i thành lý do %#', async (status, body, reason) => {
  const { model } = await serve(status, [body]);
  const error = await run(model).then(
    () => new Error('không báo lỗi'),
    (cause: unknown) => cause as Error,
  );
  expect(error).toMatchObject({ reason });
  expect(JSON.stringify(error) + error.message + (error.stack ?? '')).not.toContain(API_KEY);
});

test.each([
  ['SAFETY', 'blocked'],
  ['RECITATION', 'blocked'],
  ['MAX_TOKENS', 'too_long'],
  [undefined, 'unavailable'],
])('dừng vì %s thì không coi là trả lời xong', async (finishReason, reason) => {
  const { model } = await serve(200, [candidate([{ text: 'nửa chừng' }], finishReason)]);
  await expect(run(model)).rejects.toMatchObject({ reason });
});

test('quá tải hoặc quá giờ ở phía Google đều là đang bận', () => {
  expect([reasonOf(503, ''), reasonOf(504, '')]).toEqual(['busy', 'busy']);
});

test('không tới được nhà cung cấp', async () => {
  const model = new GeminiLanguageModel({
    apiKey: API_KEY,
    model: 'x',
    baseUrl: 'http://127.0.0.1:1',
  });
  await expect(run(model)).rejects.toMatchObject({ reason: 'unavailable' });
});

test('danh sách model chỉ gồm model viết được bài, và khóa sai thì báo là khóa sai', async () => {
  const methods = { supportedGenerationMethods: ['generateContent'] };
  const models = [
    {
      name: 'models/gemini-3.8-flash',
      displayName: 'Gemini 3.8 Flash',
      thinking: true,
      ...methods,
    },
    { name: 'models/gemini-2.5-flash', thinking: true, ...methods },
    { name: 'models/gemini-3-lite', ...methods },
    { name: 'models/gemini-3.1-flash-image', ...methods },
    { name: 'models/gemini-embedding-2', supportedGenerationMethods: ['embedContent'] },
    { name: 'models/gemma-4', ...methods },
  ];
  let status = 200;
  let key: unknown;
  server = createServer((req, res) => {
    key = req.headers['x-goog-api-key'];
    res.writeHead(status).end(JSON.stringify(status === 200 ? { models } : {}));
  }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server?.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  const provider = new GeminiProvider(`http://127.0.0.1:${port}`);
  expect(await provider.listModels(API_KEY)).toEqual([
    { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash', efforts: ['low', 'medium', 'high'] },
    { id: 'gemini-2.5-flash', name: 'gemini-2.5-flash', efforts: [] },
    { id: 'gemini-3-lite', name: 'gemini-3-lite', efforts: [] },
  ]);
  expect(key).toBe(API_KEY);
  status = 403;
  await expect(provider.listModels(API_KEY)).rejects.toMatchObject({ reason: 'key' });
});

test('mức suy nghĩ nằm trong thinkingConfig, và không chọn thì không gửi gì', async () => {
  const { model, received } = await serve(200, [candidate([{ text: 'x' }], 'STOP')]);
  await run(model);
  await run(model, { ...REQUEST, effort: null });
  const configs = received.map(
    ({ body }) => (body as { generationConfig?: unknown }).generationConfig,
  );
  expect(configs).toEqual([{ thinkingConfig: { thinkingLevel: 'low' } }, undefined]);
});
