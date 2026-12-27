import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { setTimeout as wait } from 'node:timers/promises';
import { afterEach, expect, test } from 'vitest';
import { LanguageModelError } from '../../src/interfaces/language-model.ts';
import { silenceLimitFor, streamEvents } from '../../src/repositories/model-stream.ts';

let server: Server | undefined;
afterEach(() => {
  server?.closeAllConnections();
  server?.close();
});

async function read(
  answer: (res: ServerResponse) => unknown,
  signal = new AbortController().signal,
) {
  server = createServer((_req, res) => void answer(res)).listen(0, '127.0.0.1');
  await new Promise((resolve) => server?.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  const events: string[] = [];
  const stream = streamEvents({
    url: `http://127.0.0.1:${port}`,
    headers: {},
    body: {},
    signal,
    silenceMs: 150,
    retryAfterMs: [10, 20],
    toError: (status) => new LanguageModelError(status === 503 ? 'busy' : 'unavailable', 'x'),
  });
  for await (const event of stream) events.push(event);
  return events;
}
const open = (res: ServerResponse) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream' }).flushHeaders();
};

test('dịch vụ nhận yêu cầu rồi im luôn thì báo là đang quá tải', async () => {
  await expect(read(() => undefined)).rejects.toMatchObject({ reason: 'busy' });
});

/** Mỗi lần gọi trả lời theo một mã, lần cuối lặp lại mãi. */
function answerWith(...statuses: number[]) {
  const calls: number[] = [];
  const answer = (res: ServerResponse) => {
    const status = statuses[Math.min(calls.length, statuses.length - 1)] ?? 200;
    calls.push(status);
    res.writeHead(status).end(status === 200 ? 'data: xong\n\n' : '{}');
  };
  return { answer, calls };
}

test('bị từ chối vì quá tải thì tự thử lại, rồi vẫn trả lời đủ', async () => {
  const { answer, calls } = answerWith(503, 503, 200);
  expect(await read(answer)).toEqual(['xong']);
  expect(calls).toEqual([503, 503, 200]);
});

test('thử lại đủ số lần vẫn quá tải thì báo, còn lỗi khác thì không thử lại', async () => {
  const busy = answerWith(503);
  await expect(read(busy.answer)).rejects.toMatchObject({ reason: 'busy' });
  expect(busy.calls).toHaveLength(3);
  server?.close();
  const broken = answerWith(400);
  await expect(read(broken.answer)).rejects.toMatchObject({ reason: 'unavailable' });
  expect(broken.calls).toHaveLength(1);
});

test('im giữa chừng cũng vậy', async () => {
  const answer = (res: ServerResponse) => {
    open(res);
    res.write('data: 1\n\n');
  };
  await expect(read(answer)).rejects.toMatchObject({ reason: 'busy' });
});

test('trả lời lâu hơn mức im lặng cho phép nhưng đều đặn thì không bị cắt', async () => {
  const answer = async (res: ServerResponse) => {
    open(res);
    for (let index = 0; index < 5; index++) {
      await wait(70);
      res.write(`data: ${index}\n\n`);
    }
    res.end();
  };
  expect(await read(answer)).toEqual(['0', '1', '2', '3', '4']);
});

test('chủ trang tự dừng thì không báo là quá tải', async () => {
  const stop = AbortSignal.timeout(30);
  await expect(read(() => undefined, stop)).rejects.not.toBeInstanceOf(LanguageModelError);
});

test('mức suy nghĩ cao được im lâu hơn', () => {
  expect(silenceLimitFor('high')).toBeGreaterThan(silenceLimitFor('medium'));
  expect(silenceLimitFor(null)).toBe(silenceLimitFor('medium'));
});
