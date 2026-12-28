import type { AskAssistantInput, AssistantEvent, RewriteInput } from '@personal-hub/shared';
import type { Response } from 'express';
import type { AssistantService, Caller } from '../services/assistant.service.ts';
import type { DeviceSessionService } from '../services/device-session.service.ts';
import type { RewriteService } from '../services/rewrite.service.ts';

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

type Services = {
  assistant: AssistantService;
  rewrite: RewriteService;
  deviceSessions: DeviceSessionService;
};
type Answer = (caller: Caller) => AsyncIterable<AssistantEvent>;

export class AssistantController {
  readonly #services: Services;

  constructor(services: Services) {
    this.#services = services;
  }

  async status(res: Response): Promise<void> {
    res.json({ data: await this.#services.assistant.status() });
  }

  ask(input: AskAssistantInput, currentId: string | null, res: Response): Promise<void> {
    return this.#stream(currentId, res, (caller) => this.#services.assistant.ask(input, caller));
  }

  rewrite(input: RewriteInput, currentId: string | null, res: Response): Promise<void> {
    return this.#stream(currentId, res, (caller) => this.#services.rewrite.run(input, caller));
  }

  async #stream(currentId: string | null, res: Response, answer: Answer): Promise<void> {
    const { assistant, deviceSessions } = this.#services;
    const stop = new AbortController();
    // Bấm dừng hay đóng trang thì kết nối đóng lại, và mọi việc đang chạy cũng dừng theo.
    res.once('close', () => {
      stop.abort();
    });
    const model = await assistant.openModel();
    // Đóng ngay lúc đang đọc cấu hình thì đừng gọi model, để không tốn một lượt.
    if (stop.signal.aborted) return;
    const sessionId = deviceSessions.identify(currentId);
    const isAuthorized = () => deviceSessions.isActive(sessionId);
    const stream = openStream(res);
    try {
      const events = answer({ model, signal: stop.signal, sessionId, isAuthorized });
      for await (const event of events) stream.send(event);
    } finally {
      stream.close();
    }
  }
}
