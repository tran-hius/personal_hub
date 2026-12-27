import {
  assistantEventSchema,
  readServerEvents,
  type AskAssistantInput,
  type AssistantEvent,
  type AssistantStatus,
} from '@personal-hub/shared';
import { adminData, withSession } from './admin-request.ts';
import { ConnectionError } from './connection-error.ts';
import { openStream } from './http.ts';

async function* ask(body: AskAssistantInput, signal: AbortSignal): AsyncGenerator<AssistantEvent> {
  const stream = await withSession((token) =>
    openStream('/admin/assistant/messages', { body, token, signal }),
  );
  let isComplete = false;
  try {
    for await (const data of readServerEvents(stream)) {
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
  ask,
};
