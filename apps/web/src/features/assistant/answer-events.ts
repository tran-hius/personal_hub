import type { AssistantEvent } from '@personal-hub/shared';
import type { Answer, ToolStep } from './conversation.ts';

const withStep = (steps: ToolStep[], { id, label, status }: ToolStep): ToolStep[] =>
  steps.some((step) => step.id === id)
    ? steps.map((step) => (step.id === id ? { id, label, status } : step))
    : [...steps, { id, label, status }];

/** Câu trả lời sau khi nhận thêm một sự kiện từ máy chủ. */
export function applyEvent(answer: Answer, event: AssistantEvent): Answer {
  switch (event.type) {
    case 'text':
      return { ...answer, text: answer.text + event.delta };
    case 'tool':
      return { ...answer, steps: withStep(answer.steps, event) };
    case 'draft':
      return { ...answer, draft: event.draft };
    case 'error':
      return {
        ...answer,
        state: 'failed',
        problem: { reason: event.reason, message: event.message },
      };
    case 'done':
      return { ...answer, state: 'done' };
  }
}

/** Dừng hay lỗi giữa chừng thì không còn bước nào đang chạy. */
export const endAnswer = (answer: Answer, change: Partial<Answer>): Answer => ({
  ...answer,
  ...change,
  steps: answer.steps.map((step) =>
    step.status === 'running' ? { ...step, status: 'failed' } : step,
  ),
});
