import {
  LanguageModelError,
  type LanguageModel,
  type LanguageModelProvider,
  type ModelAccess,
  type ModelChunk,
  type ModelRequest,
  type ToolCall,
} from '../../src/interfaces/language-model.ts';
import type { NewsItem, NewsSource, PageReader } from '../../src/interfaces/research.ts';

type Step = { text?: string; calls?: Omit<ToolCall, 'id'>[] } | (() => Promise<never>);

/** Model giả: mỗi lần được hỏi thì đọc bước tiếp theo trong kịch bản, và nhớ những gì đã nhận. */
export class FakeLanguageModel implements LanguageModel {
  readonly name = 'model-gia';
  readonly requests: ModelRequest[] = [];
  steps: Step[] = [];

  async *reply(request: ModelRequest, signal: AbortSignal): AsyncGenerator<ModelChunk> {
    this.requests.push({ ...request, turns: [...request.turns] });
    const step = this.steps.shift() ?? { text: 'Hết kịch bản' };
    signal.throwIfAborted();
    if (typeof step === 'function') await step();
    else {
      for (const text of step.text?.match(/.{1,8}/gs) ?? []) yield { type: 'text', text };
      const calls = (step.calls ?? []).map((call, index) => ({ ...call, id: String(index) }));
      yield { type: 'finished', calls, raw: { step } };
    }
  }
}

export const NEWS: NewsItem = {
  title: 'A new model is out',
  url: 'https://example.com/new-model',
  publishedAt: '2026-12-26T00:00:00Z',
  points: 120,
};

export class FakeResearch implements NewsSource, PageReader {
  readonly openedUrls: string[] = [];

  search = () => Promise.resolve([NEWS]);

  read = (url: string) => {
    this.openedUrls.push(url);
    return Promise.resolve({ url, title: 'A page', text: 'The text of the page' });
  };
}

export const GOOD_KEY = 'khoa-dung-1234567890';

/** Dịch vụ AI giả: chỉ nhận đúng một khóa, và nhớ đã mở model nào bằng khóa nào. */
export class FakeProvider implements LanguageModelProvider {
  readonly opened: ModelAccess[] = [];
  isDown = false;
  readonly #model: LanguageModel;

  constructor(model: LanguageModel) {
    this.#model = model;
  }

  open = (access: ModelAccess) => {
    this.opened.push(access);
    return this.#model;
  };

  listModels = (apiKey: string) => {
    if (this.isDown) return Promise.reject(new LanguageModelError('unavailable', 'mất mạng'));
    if (apiKey !== GOOD_KEY) return Promise.reject(new LanguageModelError('key', 'HTTP 400'));
    return Promise.resolve([
      {
        id: 'gemini-3.8-flash',
        name: 'Gemini 3.8 Flash',
        efforts: ['low' as const, 'high' as const],
      },
    ]);
  };
}
