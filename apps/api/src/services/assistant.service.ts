import type {
  AskAssistantInput,
  AssistantEvent,
  AssistantFailure,
  AssistantStatus,
} from '@personal-hub/shared';
import {
  LanguageModelError,
  type LanguageModel,
  type ModelTurn,
  type ToolCall,
  type ToolResult,
} from '../interfaces/language-model.ts';
import type { Logger } from '../interfaces/logger.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import type { AssistantKeyService } from './assistant-key.service.ts';
import type { SkillService } from './skill.service.ts';
import { FoundLinks } from './news-writing/found-links.ts';
import { instructionsFor, toTurns } from './news-writing/instructions.ts';
import { normalizeUrl } from './news-writing/research-tools.ts';
import type { Toolbox } from './news-writing/toolbox.ts';
import type { ToolContext } from './news-writing/writing-tool.ts';

/** Đủ để tìm, đọc vài trang rồi viết. Chặn việc model gọi công cụ mãi và dùng hết lượt miễn phí. */
const MAX_STEPS = 10;
/** Một yêu cầu có thể gọi nhiều công cụ cùng lúc, và mọi kết quả đều được gửi lại ở các bước sau. */
const MAX_TOOL_CALLS = 20;
const LINK = /https:\/\/[^\s<>"'`\]]+/g;

const MESSAGES: Record<AssistantFailure, string> = {
  quota: "You've reached the AI service's limit for now. Try again later, or choose another model.",
  daily_quota:
    "You've used up today's free requests for this model. Choose another model below the message box: each one has its own limit. This one comes back after midnight in California.",
  not_free:
    "This model isn't part of Google's free plan. Choose a Flash model below the message box, or turn on billing at Google AI Studio.",
  busy: 'This model is too busy to answer right now. Choose another one below the message box, or try again in a few minutes.',
  billing:
    'Your account at the AI service is out of credit or at its spend limit. Add credit there, or choose another service on the AI writer page.',
  key: 'The AI service rejected the API key. Enter it again on the AI writer page.',
  model: "The AI service doesn't have this model. Choose another one on the AI writer page.",
  blocked: 'The AI service refused to answer this. Try asking in another way.',
  too_long: 'The answer was too long and got cut off. Ask for a shorter part.',
  unavailable: "The AI service didn't respond. Please try again.",
  session: 'You need to sign in again.',
  too_many_steps: 'This took too many steps. Ask for a smaller part.',
};
const failure = (reason: AssistantFailure): AssistantEvent => ({
  type: 'error',
  reason,
  message: MESSAGES[reason],
});

export type Caller = {
  model: LanguageModel;
  signal: AbortSignal;
  sessionId: string;
  isAuthorized: () => Promise<boolean>;
};
type Run = {
  instructions: string;
  turns: ModelTurn[];
  effort: AskAssistantInput['effort'];
  context: ToolContext;
  caller: Caller;
  toolCalls: number;
};

type Dependencies = {
  key: AssistantKeyService;
  skills: SkillService;
  toolbox: Toolbox;
  logger: Logger;
  clock: Clock;
};

/** Dấu câu và ngoặc đóng dính sau link thường là của câu văn, nhưng có link thật kết thúc bằng ngoặc. */
const spellingsOf = (link: string): string[] => [
  link,
  link.replace(/[.,;:!?]+$/, ''),
  link.replace(/[.,;:!?)]+$/, ''),
];

/** Link trong tin nhắn của chủ trang. Link do model hay trang khác viết ra thì không tính. */
function linksFrom({ messages }: AskAssistantInput): Set<string> {
  const texts = messages.flatMap((message) => (message.role === 'user' ? [message.text] : []));
  const links = texts.flatMap((text) => text.match(LINK) ?? []).flatMap(spellingsOf);
  return new Set(links.flatMap((link) => normalizeUrl(link) ?? []));
}

/** Trợ lý viết bài. Không lưu gì: cuộc trò chuyện nằm ở trình duyệt của chủ trang. */
export class AssistantService {
  readonly #dependencies: Dependencies;
  readonly #foundLinks = new FoundLinks();

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async status(): Promise<AssistantStatus> {
    const model = await this.#dependencies.key.openModel();
    return { isReady: model !== null, model: model?.name ?? null };
  }

  /** Model đang dùng. Hỏi trước khi mở luồng, để lỗi chưa có khóa trả về như mọi API khác. */
  async openModel(): Promise<LanguageModel> {
    const model = await this.#dependencies.key.openModel();
    if (!model) throw new AppError('ASSISTANT_NOT_CONFIGURED');
    return model;
  }

  /** Mọi lỗi đều thành một sự kiện, vì lúc này phần đầu của câu trả lời có thể đã gửi đi. */
  async *ask(input: AskAssistantInput, caller: Caller): AsyncGenerator<AssistantEvent> {
    const { signal } = caller;
    const context = this.#contextOf(input, caller);
    try {
      const { skills, clock } = this.#dependencies;
      const today = clock().toISOString().slice(0, 10);
      const instructions = instructionsFor(today, await skills.listEnabled());
      const { effort } = input;
      yield* this.#work({
        instructions,
        turns: toTurns(input),
        effort,
        context,
        caller,
        toolCalls: 0,
      });
    } catch (error) {
      if (!signal.aborted) yield this.#explain(error);
    }
  }

  #contextOf(input: AskAssistantInput, { signal, sessionId }: Caller): ToolContext {
    const sent = linksFrom(input);
    return {
      signal,
      canRead: (url) => sent.has(url) || this.#foundLinks.of(sessionId).has(url),
      rememberFound: (urls) => {
        this.#foundLinks.add(sessionId, urls);
      },
    };
  }

  async *#work(run: Run): AsyncGenerator<AssistantEvent> {
    let hasText = false;
    for (let step = 0; step < MAX_STEPS; step++) {
      // Access token sống thêm tới 15 phút sau khi thiết bị bị đăng xuất từ xa, nên phải hỏi lại phiên.
      if (!(await run.caller.isAuthorized())) throw new AppError('UNAUTHENTICATED');
      let isNewStep = true;
      let calls: ToolCall[] = [];
      for await (const chunk of this.#reply(run)) {
        if (chunk.type === 'finished') {
          run.turns.push({ role: 'model', raw: chunk.raw });
          ({ calls } = chunk);
          continue;
        }
        // Chữ trước và sau khi dùng công cụ là hai đoạn khác nhau.
        yield { type: 'text', delta: hasText && isNewStep ? `\n\n${chunk.text}` : chunk.text };
        hasText = true;
        isNewStep = false;
      }
      if (calls.length === 0) {
        yield { type: 'done' };
        return;
      }
      yield* this.#useTools(calls, run, step);
    }
    yield failure('too_many_steps');
  }

  #reply({ instructions, turns, effort, caller: { model, signal } }: Run) {
    const tools = this.#dependencies.toolbox.declarations();
    return model.reply({ instructions, turns, tools, effort }, signal);
  }

  async *#useTools(calls: ToolCall[], run: Run, step: number): AsyncGenerator<AssistantEvent> {
    const { toolbox } = this.#dependencies;
    const results: ToolResult[] = [];
    run.toolCalls += calls.length;
    if (run.toolCalls > MAX_TOOL_CALLS)
      throw new LanguageModelError('too_many_steps', 'Gọi quá nhiều công cụ');
    for (const [index, call] of calls.entries()) {
      const shown = { type: 'tool', id: `${step}-${index}`, label: toolbox.label(call) } as const;
      yield { ...shown, status: 'running' };
      const { isDone, output, draft } = await toolbox.run(
        call,
        run.context,
        run.caller.isAuthorized,
      );
      yield { ...shown, status: isDone ? 'done' : 'failed' };
      if (draft) yield { type: 'draft', draft };
      results.push({ call, output });
    }
    run.turns.push({ role: 'tools', results });
  }

  #explain(error: unknown): AssistantEvent {
    if (error instanceof AppError && error.code === 'UNAUTHENTICATED') return failure('session');
    this.#dependencies.logger.error({ err: error }, 'trợ lý không trả lời được');
    return failure(error instanceof LanguageModelError ? error.reason : 'unavailable');
  }
}
