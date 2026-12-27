/** Dòng dài bất thường là dữ liệu hỏng. Không chặn thì một nguồn lỗi làm đầy bộ nhớ. */
const MAX_EVENT_LENGTH = 5_000_000;

const dataOf = (event: string): string =>
  event
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart())
    .join('\n');

/** Đọc luồng Server-Sent Events và trả về phần `data` của từng sự kiện, bỏ qua dòng giữ kết nối. */
export async function* readServerEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<string, void, undefined> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const events = pending.replace(/\r\n/g, '\n').split('\n\n');
      pending = done ? '' : (events.pop() ?? '');
      if (pending.length > MAX_EVENT_LENGTH) throw new Error('Sự kiện quá dài');
      yield* events.map(dataOf).filter((data) => data !== '');
      if (done) return;
    }
  } finally {
    // Nơi gọi dừng giữa chừng thì cắt luôn kết nối, không để dữ liệu chảy tiếp.
    await reader.cancel().catch(() => undefined);
  }
}
