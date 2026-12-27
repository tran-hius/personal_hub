import { aiEffortSchema, type AssistantModel } from '@personal-hub/shared';
import { z } from 'zod';
import {
  LanguageModelError,
  type LanguageModelProvider,
  type ModelAccess,
} from '../interfaces/language-model.ts';
import {
  CLAUDE_URL,
  claudeHeaders,
  ClaudeLanguageModel,
  toClaudeError,
} from './claude-language-model.ts';

const TIMEOUT_MS = 15_000;
const supportSchema = z.object({ supported: z.literal(true) });
const modelsSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      display_name: z.string(),
      /** Claude tự khai model nào nhận mức suy nghĩ nào. */
      capabilities: z
        .object({ effort: z.record(z.string(), z.unknown()) })
        .partial()
        .nullish(),
    }),
  ),
});

export class ClaudeProvider implements LanguageModelProvider {
  readonly #baseUrl: string;

  constructor(baseUrl = CLAUDE_URL) {
    this.#baseUrl = baseUrl;
  }

  open = (access: ModelAccess) => new ClaudeLanguageModel({ ...access, baseUrl: this.#baseUrl });

  /** Không tốn tiền. Model mới đứng trước, và model đã ngừng thì Claude tự bỏ khỏi danh sách. */
  async listModels(apiKey: string): Promise<AssistantModel[]> {
    const response = await fetch(`${this.#baseUrl}/models?limit=100`, {
      headers: claudeHeaders(apiKey),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch((error: unknown) => {
      throw new LanguageModelError('unavailable', (error as Error).message);
    });
    const body = await response.text();
    if (!response.ok) throw toClaudeError(body);
    const { data } = modelsSchema.parse(JSON.parse(body));
    return data.map(({ id, display_name: name, capabilities }) => ({
      id,
      name,
      efforts: aiEffortSchema.options.filter(
        (level) => supportSchema.safeParse(capabilities?.effort?.[level]).success,
      ),
    }));
  }
}
