import { setTimeout as wait } from 'node:timers/promises';
import { readServerEvents, type AiEffort } from '@personal-hub/shared';
import { LanguageModelError } from '../interfaces/language-model.ts';

/** Một câu trả lời dài vẫn được viết tiếp, miễn là không im lặng quá lâu. */
const LONGEST_ANSWER_MS = 10 * 60_000;

/**
 * Quá tải thường chỉ kéo dài vài giây. Bỏ cuộc ngay thì mất hết các bước tìm và đọc đã làm,
 * nên thử lại vài lần, mỗi lần đợi lâu hơn.
 */
const RETRY_AFTER_MS = [2_000, 5_000, 10_000];

/** Dịch vụ quá tải có khi nhận yêu cầu rồi im luôn, không báo lỗi. Nghĩ kỹ hơn thì được im lâu hơn. */
export const silenceLimitFor = (effort: AiEffort | null): number =>
  effort === null || effort === 'low' || effort === 'medium' ? 90_000 : 180_000;

type StreamOptions = {
  url: string;
  headers: Record<string, string>;
  body: unknown;
  /** Chủ trang bấm dừng. */
  signal: AbortSignal;
  silenceMs: number;
  retryAfterMs?: number[];
  toError: (status: number, body: string) => LanguageModelError;
};

/**
 * Gửi một câu hỏi và đọc câu trả lời theo từng sự kiện, dùng chung cho mọi dịch vụ AI.
 * Chỉ thử lại khi bị từ chối vì quá tải mà chưa nhận được chữ nào, nên không có gì bị lặp.
 */
export async function* streamEvents(options: StreamOptions): AsyncGenerator<string> {
  const { signal, retryAfterMs = RETRY_AFTER_MS } = options;
  for (const delay of [...retryAfterMs, null]) {
    let hasStarted = false;
    try {
      for await (const event of streamOnce(options)) {
        hasStarted = true;
        yield event;
      }
      return;
    } catch (error) {
      const isRefused = error instanceof BusyError && !hasStarted;
      if (!isRefused || delay === null) throw error;
      await wait(delay, undefined, { signal });
    }
  }
}

/** Dịch vụ từ chối ngay vì quá tải. Khác với im lặng, vì im lặng thì đã phải đợi rất lâu rồi. */
class BusyError extends LanguageModelError {}

/** Chủ trang tự dừng thì để nguyên lỗi dừng, còn lại đều là dịch vụ không trả lời được. */
async function* streamOnce(options: StreamOptions): AsyncGenerator<string> {
  const { url, headers, body, signal, silenceMs, toError } = options;
  const silence = new AbortController();
  const timer = setTimeout(() => {
    silence.abort();
  }, silenceMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, silence.signal, AbortSignal.timeout(LONGEST_ANSWER_MS)]),
    });
    if (!response.ok || !response.body) {
      const error = toError(response.status, await response.text());
      throw error.reason === 'busy' ? new BusyError('busy', error.message) : error;
    }
    for await (const event of readServerEvents(response.body)) {
      timer.refresh();
      yield event;
      // Thời gian nơi gọi xử lý sự kiện không tính là dịch vụ im lặng.
      timer.refresh();
    }
  } catch (error) {
    if (signal.aborted || error instanceof LanguageModelError) throw error;
    if (silence.signal.aborted) throw new LanguageModelError('busy', `Im lặng ${silenceMs} ms`);
    throw new LanguageModelError('unavailable', (error as Error).message);
  } finally {
    clearTimeout(timer);
  }
}
