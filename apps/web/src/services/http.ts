import type { ErrorResponse } from '@personal-hub/shared';
import { ApiError } from './api-error.ts';
import { API_ORIGIN, DIRECT_API } from './api-origin.ts';
import { ConnectionError } from './connection-error.ts';

/** Máy chủ miễn phí cần khoảng một phút để thức dậy, nên chờ lâu hơn thế mới coi là mất kết nối. */
const TIMEOUT_MS = 90_000;

export type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
export type RequestOptions = { body?: unknown; token?: string | null };
type FetchOptions = RequestOptions & { signal: AbortSignal };
type StreamOptions = FetchOptions & { origin?: string };
type CallOptions = FetchOptions & { origin: string; credentials?: RequestCredentials };

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    // Trang lỗi HTML của nơi đăng web, không phải câu trả lời của API.
    throw new ConnectionError();
  }
}

const request = (
  method: Method,
  path: string,
  { body, token, signal, origin, credentials }: CallOptions,
) =>
  fetch(`${origin}/api${path}`, {
    method,
    signal,
    ...(credentials && { credentials }),
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

async function assertOk(response: Response): Promise<void> {
  if (!response.ok) throw new ApiError(((await readJson(response)) as ErrorResponse).error);
}

/** Gửi một request và trả về nguyên phần JSON. Mọi lỗi đều là `ApiError` hoặc `ConnectionError`. */
export async function send<T>(
  method: Method,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const call: CallOptions = { ...options, signal, origin: API_ORIGIN, credentials: 'include' };
  const response = await request(method, path, call).catch(() => {
    throw new ConnectionError();
  });

  if (response.status === 204) return undefined as T;
  await assertOk(response);
  return (await readJson(response)) as T;
}

/** Mở một câu trả lời đi về từng phần. Nơi gọi tự quyết định khi nào dừng, qua `signal`. */
export async function openStream(
  path: string,
  { origin = DIRECT_API, ...options }: StreamOptions,
): Promise<ReadableStream<Uint8Array>> {
  const response = await request('POST', path, { ...options, origin }).catch((error: unknown) => {
    throw options.signal.aborted ? error : new ConnectionError();
  });
  await assertOk(response);
  if (!response.body) throw new ConnectionError();
  return response.body;
}
