import type { ErrorCode } from '@personal-hub/shared';
import { vi } from 'vitest';

export type Call = { method: string; path: string; body: unknown; token: string | null };
type Answer = { status: number; body?: unknown };
type Handler = (call: Call) => Answer | Promise<Answer>;

export const ok = (data: unknown, meta?: unknown): Answer => ({
  status: 200,
  body: { data, ...(meta !== undefined && { meta }) },
});
export const noContent: Answer = { status: 204 };
export const failure = (status: number, code: ErrorCode, details: unknown = null): Answer => ({
  status,
  body: { error: { code, message: `lỗi ${code}`, details } },
});
export const sessionOf = (accessToken: string) =>
  ok({ accessToken, expiresInSeconds: 900, username: 'hieu' });

/** Thay `fetch` bằng các câu trả lời viết sẵn, và ghi lại mọi request đã gửi. */
export function fakeApi(handlers: Record<string, Handler>) {
  const calls: Call[] = [];
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    const token = new Headers(init.headers).get('Authorization');
    const body: unknown = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
    const call = { method: init.method ?? 'GET', path, body, token };
    calls.push(call);
    const handler = handlers[`${call.method} ${path.split('?')[0]}`];
    if (!handler) throw new Error(`Chưa có câu trả lời cho ${call.method} ${path}`);
    const answer = await handler(call);
    return new Response(answer.body === undefined ? null : JSON.stringify(answer.body), {
      status: answer.status,
    });
  });
  return {
    calls,
    sent: (key: string) => calls.filter(({ method, path }) => `${method} ${path}` === key),
  };
}
