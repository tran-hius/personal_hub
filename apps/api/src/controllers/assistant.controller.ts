import type { AskAssistantInput, AssistantEvent } from '@personal-hub/shared';
import type { Response } from 'express';
import type { AssistantService } from '../services/assistant.service.ts';
import type { DeviceSessionService } from '../services/device-session.service.ts';

/** Model có thể nghĩ khá lâu. Không có gì đi qua thì máy chủ trung gian tưởng kết nối đã chết. */
const KEEP_ALIVE_MS = 15_000;

function openStream(res: Response) {
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    // Nginx và các proxy tương tự gom câu trả lời lại nếu không có dòng này.
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  const timer = setInterval(() => res.write(': giữ kết nối\n\n'), KEEP_ALIVE_MS);
  return {
    send: (event: AssistantEvent) => res.write(`data: ${JSON.stringify(event)}\n\n`),
    close: () => {
      clearInterval(timer);
      res.end();
    },
  };
}

export class AssistantController {
  readonly #assistant: AssistantService;
  readonly #sessions: DeviceSessionService;

  constructor(assistant: AssistantService, sessions: DeviceSessionService) {
    this.#assistant = assistant;
    this.#sessions = sessions;
  }

  async status(res: Response): Promise<void> {
    res.json({ data: await this.#assistant.status() });
  }

  async ask(input: AskAssistantInput, currentId: string | null, res: Response): Promise<void> {
    const model = await this.#assistant.openModel();
    const sessionId = this.#sessions.identify(currentId);
    const stop = new AbortController();
    // Bấm dừng hay đóng trang thì kết nối đóng lại, và mọi việc đang chạy cũng dừng theo.
    res.once('close', () => {
      stop.abort();
    });
    const isAuthorized = () => this.#sessions.isActive(sessionId);
    const stream = openStream(res);
    try {
      const events = this.#assistant.ask(input, {
        model,
        signal: stop.signal,
        sessionId,
        isAuthorized,
      });
      for await (const event of events) stream.send(event);
    } finally {
      stream.close();
    }
  }
}
