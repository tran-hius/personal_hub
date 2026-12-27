import type { AssistantFailure } from '@personal-hub/shared';
import { z } from 'zod';
import {
  LanguageModelError,
  type LanguageModel,
  type ModelChunk,
  type ModelRequest,
  type ModelTurn,
  type ToolCall,
  type ToolDeclaration,
} from '../interfaces/language-model.ts';
import { silenceLimitFor, streamEvents } from './model-stream.ts';

export const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta';

const partSchema = z.looseObject({
  text: z.string().optional(),
  thought: z.boolean().optional(),
  functionCall: z
    .looseObject({ id: z.string().optional(), name: z.string(), args: z.unknown().optional() })
    .optional(),
});
type Part = z.infer<typeof partSchema>;

const chunkSchema = z.looseObject({
  candidates: z
    .array(
      z.looseObject({
        content: z.looseObject({ parts: z.array(partSchema).default([]) }).optional(),
        finishReason: z.string().optional(),
      }),
    )
    .default([]),
  promptFeedback: z.looseObject({ blockReason: z.string().optional() }).optional(),
});

const BLOCKED = new Set([
  'SAFETY',
  'RECITATION',
  'BLOCKLIST',
  'PROHIBITED_CONTENT',
  'SPII',
  'LANGUAGE',
]);

function readChunk(data: string): { parts: Part[]; finishReason: string | undefined } {
  const { candidates, promptFeedback } = chunkSchema.parse(JSON.parse(data));
  if (promptFeedback?.blockReason)
    throw new LanguageModelError('blocked', promptFeedback.blockReason);
  const [candidate] = candidates;
  return { parts: candidate?.content?.parts ?? [], finishReason: candidate?.finishReason };
}

function assertFinished(finishReason: string | undefined): void {
  if (finishReason === 'STOP') return;
  if (finishReason === 'MAX_TOKENS') throw new LanguageModelError('too_long', finishReason);
  if (finishReason !== undefined && BLOCKED.has(finishReason))
    throw new LanguageModelError('blocked', finishReason);
  throw new LanguageModelError('unavailable', finishReason ?? 'Câu trả lời bị cắt giữa chừng');
}

/** Model chỉ dành cho gói trả tiền thì lượt miễn phí bằng 0, nên đợi bao lâu cũng không dùng được. */
const NO_FREE_QUOTA = /limit: 0(?![\d.]*\d)/;

/** Hết lượt trong phút thì đợi là được, hết lượt trong ngày thì phải đổi model. Google ghi rõ trong `quotaId`. */
function quotaReasonOf(body: string): AssistantFailure {
  if (NO_FREE_QUOTA.test(body)) return 'not_free';
  return /quotaId"\s*:\s*"[^"]*PerDay/.test(body) ? 'daily_quota' : 'quota';
}

export function reasonOf(status: number, body: string): AssistantFailure {
  if (status === 429) return quotaReasonOf(body);
  if (status === 503 || status === 504) return 'busy';
  if (status === 404) return 'model';
  if (status === 401 || status === 403 || body.includes('API_KEY_INVALID')) return 'key';
  return 'unavailable';
}

/** Gemini chỉ nhận một phần của JSON Schema. */
function toParameters({ input }: ToolDeclaration): unknown {
  return JSON.parse(
    JSON.stringify(z.toJSONSchema(input, { io: 'input' }), (key, value: unknown) =>
      key === '$schema' || key === 'additionalProperties' ? undefined : value,
    ),
  );
}

function toContent(turn: ModelTurn): unknown {
  switch (turn.role) {
    case 'user':
      return { role: 'user', parts: [{ text: turn.text }] };
    case 'assistant':
      return { role: 'model', parts: [{ text: turn.text }] };
    case 'model':
      return turn.raw;
    case 'tools':
      return {
        role: 'user',
        parts: turn.results.map(({ call, output }) => ({
          functionResponse: { id: call.id, name: call.name, response: output },
        })),
      };
  }
}

const toBody = ({ instructions, turns, tools, effort }: ModelRequest) => ({
  systemInstruction: { parts: [{ text: instructions }] },
  contents: turns.map(toContent),
  ...(effort && { generationConfig: { thinkingConfig: { thinkingLevel: effort } } }),
  ...(tools.length > 0 && {
    tools: [
      {
        functionDeclarations: tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          parameters: toParameters(tool),
        })),
      },
    ],
  }),
});

/** Có bản Gemini không gửi mã của lần gọi, nên tự đặt để ghép đúng kết quả. */
const callsOf = (parts: Part[]): ToolCall[] =>
  parts.flatMap(({ functionCall }, index) =>
    functionCall
      ? [
          {
            id: functionCall.id ?? `call-${index}`,
            name: functionCall.name,
            input: functionCall.args ?? {},
          },
        ]
      : [],
  );

type Options = { apiKey: string; model: string; baseUrl?: string };

/** Gemini qua REST. Khóa chỉ nằm trong header, không vào địa chỉ hay thông báo lỗi. */
export class GeminiLanguageModel implements LanguageModel {
  readonly name: string;
  readonly #url: string;
  readonly #apiKey: string;

  constructor({ apiKey, model, baseUrl = GEMINI_URL }: Options) {
    this.name = model;
    this.#url = `${baseUrl}/models/${model}:streamGenerateContent?alt=sse`;
    this.#apiKey = apiKey;
  }

  async *reply(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelChunk> {
    const parts: Part[] = [];
    let finishReason: string | undefined;
    for await (const data of this.#events(request, signal)) {
      const chunk = readChunk(data);
      finishReason = chunk.finishReason ?? finishReason;
      for (const part of chunk.parts) {
        // Giữ nguyên từng phần, vì Gemini đòi nhận lại đúng chữ ký đi kèm mỗi phần.
        parts.push(part);
        if (part.text && !part.thought) yield { type: 'text', text: part.text };
      }
    }
    assertFinished(finishReason);
    yield { type: 'finished', calls: callsOf(parts), raw: { role: 'model', parts } };
  }

  #events(request: ModelRequest, signal: AbortSignal): AsyncGenerator<string> {
    return streamEvents({
      url: this.#url,
      headers: { 'x-goog-api-key': this.#apiKey },
      body: toBody(request),
      signal,
      silenceMs: silenceLimitFor(request.effort),
      toError: (status, body) => new LanguageModelError(reasonOf(status, body), `HTTP ${status}`),
    });
  }
}
