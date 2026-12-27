import { isApiError } from './api-error.ts';
import { send, type Method } from './http.ts';
import { session } from './session.ts';

/** Access token hết hạn thì tự gia hạn rồi gửi lại đúng một lần. */
export async function withSession<T>(request: (token: string | null) => Promise<T>): Promise<T> {
  const attempt = () => request(session.state.get().accessToken);
  try {
    return await attempt();
  } catch (error) {
    if (!isApiError(error, 'UNAUTHENTICATED') || !(await session.refresh())) throw error;
    return attempt();
  }
}

/** Gọi API quản trị. */
export const adminRequest = <T>(method: Method, path: string, body?: unknown): Promise<T> =>
  withSession((token) => send<T>(method, `/admin${path}`, { body, token }));

/** Phần `data` của response, dùng cho mọi API trả một đối tượng hoặc một mảng không phân trang. */
export async function adminData<T>(method: Method, path: string, body?: unknown): Promise<T> {
  return (await adminRequest<{ data: T }>(method, path, body)).data;
}
