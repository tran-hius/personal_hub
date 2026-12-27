import type { AssistantDraft, AssistantFailure, AssistantMessage } from '@personal-hub/shared';
import { withAttachments, type Attachment } from './attachment.ts';

export type ToolStep = { id: string; label: string; status: 'running' | 'done' | 'failed' };
/** `stopped`: chủ trang bấm dừng, hoặc trang đóng lại khi câu trả lời còn dở. */
type AnswerState = 'running' | 'done' | 'stopped' | 'failed';

export type Question = {
  id: string;
  role: 'user';
  text: string;
  /** Câu hỏi lưu từ bản trước thì không có trường này. */
  attachments?: Attachment[];
};
export type Answer = {
  id: string;
  role: 'assistant';
  text: string;
  steps: ToolStep[];
  draft: AssistantDraft | null;
  /** Mã của bài nháp đã lưu từ `draft`. */
  savedAs: string | null;
  state: AnswerState;
  problem: { reason: AssistantFailure | null; message: string } | null;
};
export type Message = Question | Answer;
export type Conversation = { id: string; updatedAt: string; messages: Message[] };

const MAX_SENT_MESSAGES = 60;
const TITLE_LENGTH = 60;

export const newConversation = (): Conversation => ({
  id: crypto.randomUUID(),
  updatedAt: new Date().toISOString(),
  messages: [],
});

export const newAnswer = (): Answer => ({
  id: crypto.randomUUID(),
  role: 'assistant',
  text: '',
  steps: [],
  draft: null,
  savedAs: null,
  state: 'running',
  problem: null,
});

/** Câu hỏi đầu tiên là tên của cuộc trò chuyện. */
export function titleOfConversation({ messages }: Conversation): string {
  const [first] = messages;
  const attached = first?.role === 'user' ? first.attachments?.[0]?.name : undefined;
  const line = first?.text.trim().split('\n')[0] || (attached ?? '');
  if (line === '') return 'New chat';
  return line.length > TITLE_LENGTH ? `${line.slice(0, TITLE_LENGTH).trimEnd()}...` : line;
}

export const lastDraftOf = ({ messages }: Conversation): Answer | undefined =>
  messages.findLast(
    (message): message is Answer => message.role === 'assistant' && message.draft !== null,
  );

/** Chỉ gửi kèm bản nháp mới nhất. Các bản cũ rất dài mà không còn dùng nữa. */
export function toSentMessages(conversation: Conversation): AssistantMessage[] {
  const latest = lastDraftOf(conversation);
  return conversation.messages.slice(-MAX_SENT_MESSAGES).map((message) =>
    message.role === 'user'
      ? { role: 'user', text: withAttachments(message.text, message.attachments) }
      : {
          role: 'assistant',
          text: message.text,
          draft: message === latest ? message.draft : null,
        },
  );
}
