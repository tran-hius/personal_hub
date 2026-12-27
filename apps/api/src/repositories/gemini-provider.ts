import type { AiEffort, AssistantModel } from '@personal-hub/shared';
import { z } from 'zod';
import {
  LanguageModelError,
  type LanguageModelProvider,
  type ModelAccess,
} from '../interfaces/language-model.ts';
import { GEMINI_URL, GeminiLanguageModel, reasonOf } from './gemini-language-model.ts';

const TIMEOUT_MS = 15_000;
const modelsSchema = z.object({
  models: z
    .array(
      z.object({
        name: z.string(),
        displayName: z.string().optional(),
        thinking: z.boolean().default(false),
        supportedGenerationMethods: z.array(z.string()).default([]),
      }),
    )
    .default([]),
});
/**
 * Google chỉ cho biết model có suy nghĩ hay không. Từ Gemini 3 trở đi mọi model viết chữ đều nhận ba mức này.
 * Gemini 2.5 dùng một kiểu thiết lập khác, nên coi như không chỉnh được.
 */
const effortsOf = (id: string, canThink: boolean): AiEffort[] => {
  const version = Number(/^gemini-(\d+)/.exec(id)?.[1] ?? 0);
  return canThink && version >= 3 ? ['low', 'medium', 'high'] : [];
};
/** Các model này trả lời bằng ảnh, giọng nói hoặc điều khiển máy, không viết bài được. */
const NOT_FOR_WRITING = /image|tts|audio|live|embedding|robotics|computer-use/;

export class GeminiProvider implements LanguageModelProvider {
  readonly #baseUrl: string;

  constructor(baseUrl = GEMINI_URL) {
    this.#baseUrl = baseUrl;
  }

  open = (access: ModelAccess) => new GeminiLanguageModel({ ...access, baseUrl: this.#baseUrl });

  async listModels(apiKey: string): Promise<AssistantModel[]> {
    const response = await fetch(`${this.#baseUrl}/models?pageSize=200`, {
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch((error: unknown) => {
      throw new LanguageModelError('unavailable', (error as Error).message);
    });
    const body = await response.text();
    if (!response.ok)
      throw new LanguageModelError(reasonOf(response.status, body), `HTTP ${response.status}`);
    return modelsSchema.parse(JSON.parse(body)).models.flatMap((model) => {
      const id = model.name.replace(/^models\//, '');
      const canWrite =
        id.startsWith('gemini-') &&
        model.supportedGenerationMethods.includes('generateContent') &&
        !NOT_FOR_WRITING.test(id);
      return canWrite
        ? [{ id, name: model.displayName ?? id, efforts: effortsOf(id, model.thinking) }]
        : [];
    });
  }
}
