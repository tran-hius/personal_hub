import type { AssistantEvent, AssistantFailure } from '@personal-hub/shared';
import { LanguageModelError } from '../../interfaces/language-model.ts';
import type { Logger } from '../../interfaces/logger.ts';
import { AppError } from '../../utils/app-error.ts';

const MESSAGES: Record<AssistantFailure, string> = {
  quota: "You've reached the AI service's limit for now. Try again later, or choose another model.",
  daily_quota:
    "You've used up today's free requests for this model. Choose another model in the chat or on the AI writer page: each one has its own limit. This one comes back after midnight in California.",
  not_free:
    "This model isn't part of Google's free plan. Choose a Flash model in the chat or on the AI writer page, or turn on billing at Google AI Studio.",
  busy: 'This model is too busy to answer right now. Choose another one in the chat or on the AI writer page, or try again in a few minutes.',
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
export const failure = (reason: AssistantFailure): AssistantEvent => ({
  type: 'error',
  reason,
  message: MESSAGES[reason],
});

/** Đổi lỗi thành lời giải thích cho chủ trang. Lý do thật nằm trong log. */
export function explainFailure(error: unknown, logger: Logger): AssistantEvent {
  if (error instanceof AppError && error.code === 'UNAUTHENTICATED') return failure('session');
  logger.error({ err: error }, 'trợ lý không trả lời được');
  return failure(error instanceof LanguageModelError ? error.reason : 'unavailable');
}
