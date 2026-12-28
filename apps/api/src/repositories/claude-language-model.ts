import type { AssistantFailure } from '@personal-hub/shared';
import { z } from 'zod';
import {
  LanguageModelError,
  type LanguageModel,
  type ModelAccess,
  type ModelChunk,
  type ModelRequest,
  type ModelTurn,
  type ToolCall,
} from '../interfaces/language-model.ts';
import { ClaudeMessage } from './claude-message.ts';
import { silenceLimitFor, streamEvents } from './model-stream.ts';

export const CLAUDE_URL = 'https://api.anthropic.com/v1';
export const claudeHeaders = (apiKey: string) => ({
  'x-api-key': apiKey,
  'anthropic-version': '2026-10-21',
});
/** Đủ cho một bài dài kèm phần suy nghĩ. Hai mức cao nhất nghĩ nhiều hơn hẳn nên cần gấp đôi. */
const maxTokensFor = (effort: ModelRequest['effort']) =>
  effort === 'xhigh' || effort === 'max' ? 64_000 : 32_000;
/** Các bước sau gửi lại phần đầu y hệt. Đánh dấu để Claude đọc lại từ bộ nhớ đệm, rẻ hơn nhiều. */
const CACHED = { cache_control: { type: 'ephemeral' } };

const errorSchema = z.looseObject({
  error: z.looseObject({ type: z.string(), message: z.string() }),
});

const REASONS: Record<string, AssistantFailure> = {
  authentication_error: 'key',
  permission_error: 'key',
  billing_error: 'billing',
  not_found_error: 'model',
  rate_limit_error: 'quota',
  request_too_large: 'too_long',
  overloaded_error: 'busy',
  timeout_error: 'busy',
};
/** Chạm mức chi tiêu do chủ tài khoản tự đặt thì API trả lỗi 400 chung, chỉ phần chữ nói rõ lý do. */
const SPENDING = /credit balance|spend limit|usage limit/i;

/** Lỗi của Claude có cùng một dạng, dù về bằng mã HTTP hay giữa luồng. */
export function toClaudeError(body: string): LanguageModelError {
  const { type, message } = readError(body);
  const reason = SPENDING.test(message) ? 'billing' : (REASONS[type] ?? 'unavailable');
  return new LanguageModelError(reason, type);
}

function readError(body: string): { type: string; message: string } {
  try {
    return errorSchema.parse(JSON.parse(body)).error;
  } catch {
    return { type: 'Câu trả lời không phải của Claude API', message: '' };
  }
}

type Message = { role: 'user' | 'assistant'; content: unknown[] };

function toMessage(turn: ModelTurn): Message {
  switch (turn.role) {
    case 'user':
    case 'assistant':
      return { role: turn.role, content: [{ type: 'text', text: turn.text }] };
    case 'model':
      return { role: 'assistant', content: turn.raw as unknown[] };
    case 'tools':
      return {
        role: 'user',
        content: turn.results.map(({ call, output }) => ({
          type: 'tool_result',
          tool_use_id: call.id,
          content: JSON.stringify(output),
          ...('error' in output && { is_error: true }),
        })),
      };
  }
}

/** Lượt cuối luôn là của chủ trang hoặc kết quả công cụ, nên phần cuối của nó đánh dấu được. */
function withCacheMark(messages: Message[]): Message[] {
  const last = messages.at(-1);
  if (!last) return messages;
  const content = last.content.map((block, index) =>
    index === last.content.length - 1 ? { ...(block as object), ...CACHED } : block,
  );
  return [...messages.slice(0, -1), { ...last, content }];
}

const toBody = (model: string, { instructions, turns, tools, effort }: ModelRequest) => ({
  model,
  max_tokens: maxTokensFor(effort),
  ...(effort && { output_config: { effort } }),
  stream: true,
  // Dấu ở đây tính cả phần mô tả công cụ, vì phần đó đứng trước.
  system: [{ type: 'text', text: instructions, ...CACHED }],
  ...(tools.length > 0 && {
    tools: tools.map(({ name, description, input }) => {
      return { name, description, input_schema: z.toJSONSchema(input, { io: 'input' }) };
    }),
  }),
  messages: withCacheMark(turns.map(toMessage)),
});

function assertFinished(stopReason: string | null): void {
  if (stopReason === 'end_turn' || stopReason === 'tool_use') return;
  if (stopReason === 'refusal') throw new LanguageModelError('blocked', stopReason);
  const isTooLong = stopReason === 'max_tokens' || stopReason === 'model_context_window_exceeded';
  throw new LanguageModelError(
    isTooLong ? 'too_long' : 'unavailable',
    stopReason ?? 'Câu trả lời bị cắt giữa chừng',
  );
}

/** Claude qua REST. Khóa chỉ nằm trong header, không vào địa chỉ hay thông báo lỗi. */
export class ClaudeLanguageModel implements LanguageModel {
  readonly name: string;
  readonly #apiKey: string;
  readonly #baseUrl: string;

  constructor({ apiKey, model, baseUrl = CLAUDE_URL }: ModelAccess & { baseUrl?: string }) {
    this.name = model;
    this.#apiKey = apiKey;
    this.#baseUrl = baseUrl;
  }

  async *reply(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelChunk> {
    const message = new ClaudeMessage();
    for await (const data of this.#events(request, signal)) {
      const event = JSON.parse(data) as { type?: string };
      if (event.type === 'error') throw toClaudeError(data);
      const text = message.accept(event);
      if (text !== '') yield { type: 'text', text };
    }
    assertFinished(message.stopReason);
    const calls: ToolCall[] = message.stopReason === 'tool_use' ? message.toolCalls() : [];
    yield { type: 'finished', calls, raw: message.content() };
  }

  #events(request: ModelRequest, signal: AbortSignal): AsyncGenerator<string> {
    return streamEvents({
      url: `${this.#baseUrl}/messages`,
      headers: claudeHeaders(this.#apiKey),
      body: toBody(this.name, request),
      signal,
      silenceMs: silenceLimitFor(request.effort),
      toError: (_status, body) => toClaudeError(body),
    });
  }
}
