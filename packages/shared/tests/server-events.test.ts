import { expect, test } from 'vitest';
import { readServerEvents } from '../src/index.ts';

const streamOf = (chunks: Uint8Array[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });

async function read(chunks: Uint8Array[]): Promise<string[]> {
  const events: string[] = [];
  for await (const event of readServerEvents(streamOf(chunks))) events.push(event);
  return events;
}

const TEXT =
  ': giữ kết nối\n\ndata: {"a":"ngọn đồi"}\n\nevent: x\r\ndata: hai\r\ndata: dòng\r\n\r\ndata: cuối';

test.each([1, 2, 3, 7, 1000])('đọc đúng khi dữ liệu tới từng mẩu %i byte', async (size) => {
  const bytes = new TextEncoder().encode(TEXT);
  const chunks = Array.from({ length: Math.ceil(bytes.length / size) }, (_, index) =>
    bytes.slice(index * size, (index + 1) * size),
  );
  expect(await read(chunks)).toEqual(['{"a":"ngọn đồi"}', 'hai\ndòng', 'cuối']);
});

test('nơi đọc dừng sớm thì nguồn cũng dừng', async () => {
  let isCancelled = false;
  const endless = new ReadableStream<Uint8Array>({
    pull: (controller) => {
      controller.enqueue(new TextEncoder().encode('data: x\n\n'));
    },
    cancel: () => {
      isCancelled = true;
    },
  });
  for await (const event of readServerEvents(endless)) if (event) break;
  expect(isCancelled).toBe(true);
});
