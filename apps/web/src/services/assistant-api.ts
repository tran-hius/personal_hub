import {
  assistantEventSchema,
  readServerEvents,
  type AskAssistantInput,
  type AssistantEvent,
  type AssistantStatus,
  type RewriteInput,
} from '@personal-hub/shared';
import { adminData, withSession } from './admin-request.ts';
import { ConnectionError } from './connection-error.ts';
import { openStream } from './http.ts';

type Question = { path: string; body: AskAssistantInput | RewriteInput; signal: AbortSignal };

async function* stream({ path, body, signal }: Question): AsyncGenerator<AssistantEvent> {
  const answer = await withSession((token) => openStream(path, { body, token, signal }));
  let isComplete = false;
  try {
    for await (const data of readServerEvents(answer)) {
      const event = assistantEventSchema.parse(JSON.parse(data));
      isComplete = event.type === 'done' || event.type === 'error';
      yield event;
    }
  } catch (error) {
    throw signal.aborted ? error : new ConnectionError();
  }
  // Máy chủ tắt giữa chừng thì luồng cũng kết thúc êm, nên phải tự nhận ra câu trả lời còn dở.
  if (!isComplete) throw new ConnectionError();
}

export const assistantApi = {
  status: () => adminData<AssistantStatus>('GET', '/assistant'),
  ask: (body: AskAssistantInput, signal: AbortSignal) =>
    stream({ path: '/admin/assistant/messages', body, signal }),
  rewrite: (body: RewriteInput, signal: AbortSignal) =>
    stream({ path: '/admin/assistant/rewrite', body, signal }),
};
