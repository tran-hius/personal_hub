import type { AskAssistantInput } from '@personal-hub/shared';
import { messageOf } from '../../services/api-error.ts';
import { assistantApi } from '../../services/assistant-api.ts';
import { applyEvent, endAnswer } from './answer-events.ts';
import { newAnswer, toSentMessages, type Answer, type Conversation } from './conversation.ts';

/** Những gì đi kèm mọi câu hỏi: trang đang đứng và mức suy nghĩ. */
export type AskOptions = Omit<AskAssistantInput, 'messages'>;

/** Một lần trả lời, từ lúc gửi câu hỏi tới lúc xong, bị dừng hoặc lỗi. */
export class AnswerRun {
  readonly #asked: Conversation;
  readonly #onChange: (conversation: Conversation) => void;
  readonly #controller = new AbortController();
  #isAbandoned = false;
  #answer = newAnswer();

  constructor(asked: Conversation, onChange: (conversation: Conversation) => void) {
    this.#asked = asked;
    this.#onChange = onChange;
  }

  /** Cuộc trò chuyện kèm phần đã nhận được tới lúc này. */
  get conversation(): Conversation {
    const messages = [...this.#asked.messages, this.#answer];
    return { ...this.#asked, updatedAt: new Date().toISOString(), messages };
  }

  async start(options: AskOptions): Promise<void> {
    const { signal } = this.#controller;
    this.#show(this.#answer);
    try {
      const input = { messages: toSentMessages(this.#asked), ...options };
      for await (const event of assistantApi.ask(input, signal)) {
        signal.throwIfAborted();
        this.#show(applyEvent(this.#answer, event));
      }
    } catch (error) {
      const problem = { reason: null, message: messageOf(error) };
      this.#show(
        endAnswer(
          this.#answer,
          signal.aborted ? { state: 'stopped' } : { state: 'failed', problem },
        ),
      );
    }
  }

  /** Dừng và giữ lại phần đã nhận. */
  stop(): void {
    this.#controller.abort();
  }

  /** Dừng và không báo gì thêm, vì cuộc trò chuyện đã bị xóa. */
  abandon(): void {
    this.#isAbandoned = true;
    this.#controller.abort();
  }

  #show(answer: Answer): void {
    this.#answer = answer;
    if (!this.#isAbandoned) this.#onChange(this.conversation);
  }
}
