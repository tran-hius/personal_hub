import type { AiEffort, AiService, AssistantFailure, AssistantModel } from '@personal-hub/shared';
import type { z } from 'zod';

export type ToolCall = { id: string; name: string; input: unknown };
export type ToolResult = { call: ToolCall; output: object };
export type ToolDeclaration = { name: string; description: string; input: z.ZodType };

/** `model` giữ nguyên câu trả lời theo dạng riêng của nhà cung cấp, để gửi lại đúng như đã nhận. */
export type ModelTurn =
  | { role: 'user' | 'assistant'; text: string }
  | { role: 'model'; raw: unknown }
  | { role: 'tools'; results: ToolResult[] };

export type ModelRequest = {
  instructions: string;
  turns: ModelTurn[];
  tools: ToolDeclaration[];
  effort: AiEffort | null;
};

/** `finished` luôn đứng cuối. Có `calls` thì model đang đợi kết quả của các công cụ đó. */
export type ModelChunk =
  { type: 'text'; text: string } | { type: 'finished'; calls: ToolCall[]; raw: unknown };

/** Một model ngôn ngữ. Đổi nhà cung cấp thì chỉ viết lại phần cài đặt của interface này. */
export interface LanguageModel {
  readonly name: string;
  reply(request: ModelRequest, signal: AbortSignal): AsyncIterable<ModelChunk>;
}

export type ModelAccess = { apiKey: string; model: string };

/** Mở một model bằng khóa của chủ trang, và cho biết khóa đó dùng được những model nào. */
export interface LanguageModelProvider {
  open(access: ModelAccess): LanguageModel;
  /** Ném `LanguageModelError` với lý do `key` khi khóa sai. */
  listModels(apiKey: string): Promise<AssistantModel[]>;
}

export type LanguageModelProviders = Record<AiService, LanguageModelProvider>;
/** Khóa và model dùng khi chủ trang chưa chọn gì ở trang quản trị. */
export type AiDefaults = Record<AiService, { apiKey: string | null; model: string }>;

/** Nhà cung cấp không trả lời được. `message` chỉ để ghi log. */
export class LanguageModelError extends Error {
  override readonly name = 'LanguageModelError';
  readonly reason: AssistantFailure;

  constructor(reason: AssistantFailure, message: string) {
    super(message);
    this.reason = reason;
  }
}
