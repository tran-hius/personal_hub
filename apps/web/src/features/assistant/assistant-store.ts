import type { AssistantDraft, AssistantStatus } from '@personal-hub/shared';
import { isApiError } from '../../services/api-error.ts';
import { assistantApi } from '../../services/assistant-api.ts';
import { Observable } from '../../services/observable.ts';
import { AnswerRun, type AskOptions } from './answer-run.ts';
import type { ModelChoice } from './model-choices.ts';
import type { Attachment } from './attachment.ts';
import {
  lastDraftOf,
  newConversation,
  type Answer,
  type Conversation,
  type Question,
} from './conversation.ts';
import { conversationStorage, type PanelState } from './conversation-storage.ts';

export type Readiness = AssistantStatus | 'unknown' | 'signed-out' | 'unreachable';
export type AssistantState = PanelState & {
  conversation: Conversation;
  readiness: Readiness;
  /** Cuộc trò chuyện đang đợi trả lời. Cả trang chỉ có một yêu cầu chạy cùng lúc. */
  runningId: string | null;
  sharesDraft: boolean;
  /** Những gì sẽ gửi kèm câu hỏi sắp tới. */
  attachments: Attachment[];
  /** Trống khi chưa tải xong. */
  models: ModelChoice[];
};
type PanelChange = Partial<
  Pick<
    AssistantState,
    'isOpen' | 'isExpanded' | 'input' | 'sharesDraft' | 'attachments' | 'effort' | 'models'
  >
>;

const PANEL_FIELDS = ['isOpen', 'isExpanded', 'input', 'effort', 'activeId'] as const;

function initialState(): AssistantState {
  const panel = conversationStorage.readPanel();
  const saved = conversationStorage.list().find(({ id }) => id === panel.activeId);
  const conversation = saved ?? newConversation();
  return {
    isOpen: panel.isOpen ?? false,
    isExpanded: panel.isExpanded ?? false,
    input: panel.input ?? '',
    effort: panel.effort ?? 'medium',
    activeId: conversation.id,
    conversation,
    readiness: 'unknown',
    runningId: null,
    sharesDraft: true,
    attachments: [],
    models: [],
  };
}

/**
 * Trợ lý duy nhất của cả ứng dụng. Nằm ngoài React, nên đổi trang không làm mất cuộc trò chuyện,
 * chữ đang gõ hay yêu cầu đang chạy.
 */
export class AssistantStore {
  readonly state = new Observable<AssistantState>(initialState());
  #run: AnswerRun | null = null;

  setPanel(change: PanelChange): void {
    this.#set(change);
  }

  startNew(): void {
    this.#set({ conversation: newConversation() });
  }

  /** Luôn đọc bản mới nhất, vì danh sách đang hiện có thể cũ hơn câu trả lời vừa xong. */
  open(id: string): void {
    const running = this.#run?.conversation;
    const conversation = running?.id === id ? running : conversationStorage.find(id);
    if (conversation) this.#set({ conversation });
  }

  remove(id: string): void {
    if (this.#run?.conversation.id === id) this.#abandon();
    conversationStorage.remove(id);
    if (this.state.get().conversation.id === id) this.startNew();
  }

  /** Đăng xuất: dừng việc đang chạy và xóa mọi thứ khỏi trình duyệt. */
  forget(): void {
    this.#abandon();
    conversationStorage.clear();
    this.state.set(initialState());
  }

  async checkReadiness(): Promise<void> {
    const readiness = await assistantApi
      .status()
      .catch((error: unknown): Readiness =>
        isApiError(error, 'UNAUTHENTICATED') ? 'signed-out' : 'unreachable',
      );
    this.#set({ readiness });
  }

  stop(): void {
    this.#run?.stop();
  }

  async send(text: string, options: AskOptions, attachments: Attachment[] = []): Promise<void> {
    const { conversation } = this.state.get();
    const question: Question = {
      id: crypto.randomUUID(),
      role: 'user',
      text: text.trim(),
      attachments,
    };
    if (question.text === '' && attachments.length === 0) return;
    await this.#answer([...conversation.messages, question], options);
  }

  /** Hỏi lại câu cuối, thay cho câu trả lời bị lỗi hoặc bị dừng. */
  async retry(options: AskOptions): Promise<void> {
    const { messages } = this.state.get().conversation;
    const last = messages.findLastIndex(({ role }) => role === 'user');
    if (last !== -1) await this.#answer(messages.slice(0, last + 1), options);
  }

  /** Đang trả lời thì các tin trước bị khóa, để phần sửa không bị câu trả lời ghi đè. */
  changeAnswer(id: string, change: (answer: Answer) => Partial<Answer>): void {
    const { conversation, runningId } = this.state.get();
    if (runningId === conversation.id) return;
    const messages = conversation.messages.map((message) =>
      message.id === id && message.role === 'assistant'
        ? { ...message, ...change(message) }
        : message,
    );
    this.#set({ conversation: { ...conversation, messages } });
    conversationStorage.save(this.state.get().conversation);
  }

  async #answer(messages: Conversation['messages'], options: AskOptions): Promise<void> {
    if (this.#run) return;
    const asked = { ...this.state.get().conversation, messages };
    let savedDraft = lastDraftOf(asked)?.draft;
    const run = new AnswerRun(asked, (conversation) => {
      // Bản nháp tốn nhiều lượt hỏi mới có, nên lưu ngay, không đợi câu trả lời xong.
      const draft = lastDraftOf(conversation)?.draft;
      if (draft !== savedDraft) conversationStorage.save(conversation);
      savedDraft = draft;
      if (this.state.get().conversation.id === conversation.id) this.#set({ conversation });
    });
    this.#run = run;
    this.#set({ runningId: asked.id });
    // Lưu ngay, để tải lại trang giữa chừng vẫn còn câu hỏi.
    conversationStorage.save(run.conversation);
    await run.start(options);
    if (this.#run !== run) return;
    conversationStorage.save(run.conversation);
    this.#run = null;
    this.#set({ runningId: null });
  }

  #abandon(): void {
    this.#run?.abandon();
    this.#run = null;
    this.#set({ runningId: null });
  }

  #set(change: Partial<AssistantState>): void {
    const previous = this.state.get();
    const changed = { ...previous, ...change };
    const next = { ...changed, activeId: changed.conversation.id };
    this.state.set(next);
    if (PANEL_FIELDS.every((field) => next[field] === previous[field])) return;
    const { isOpen, isExpanded, input, effort, activeId } = next;
    conversationStorage.savePanel({ isOpen, isExpanded, input, effort, activeId });
  }
}

export const assistant = new AssistantStore();

/** Sửa bản nháp trong một câu trả lời. */
export const editDraft = (answerId: string, change: Partial<AssistantDraft>): void => {
  assistant.changeAnswer(answerId, ({ draft }) => ({ draft: draft && { ...draft, ...change } }));
};
