import type { EmailCodeInput, LoginInput, Session } from '@personal-hub/shared';
import { isApiError } from './api-error.ts';
import { send } from './http.ts';
import { ownerDevice } from './owner-device.ts';
import { Observable } from './observable.ts';

/**
 * `expired`: đang dùng thì phiên hết hạn, nên phải giữ nguyên trang đang mở để không mất bài đang viết.
 * `unreachable`: chưa hỏi được máy chủ nên chưa biết đã đăng nhập hay chưa.
 */
export type SessionStatus = 'checking' | 'signed-in' | 'signed-out' | 'expired' | 'unreachable';

type SessionState = { status: SessionStatus; accessToken: string | null; username?: string };

/** Access token chỉ nằm trong bộ nhớ của trang. Tải lại trang thì xin lại bằng cookie. */
export class SessionStore {
  readonly state = new Observable<SessionState>({ status: 'checking', accessToken: null });
  #refreshing: Promise<boolean> | null = null;
  /** Tăng khi đăng xuất, để kết quả gia hạn về muộn không mở lại phiên đã đóng. */
  #generation = 0;

  async signIn(credentials: LoginInput): Promise<void> {
    this.#open(await send('POST', '/auth/login', { body: credentials }));
  }

  /** Nhiều request cùng gặp token hết hạn thì chỉ gia hạn một lần. Trả về còn đăng nhập hay không. */
  refresh(): Promise<boolean> {
    this.#refreshing ??= this.#refresh().finally(() => {
      this.#refreshing = null;
    });
    return this.#refreshing;
  }

  /** Dùng khi mở trang: không ném lỗi, kết quả nằm ở trạng thái. */
  async restore(): Promise<void> {
    this.state.set({ status: 'checking', accessToken: null });
    await this.refresh().catch(() => {
      this.state.set({ status: 'unreachable', accessToken: null });
    });
  }

  async signOut(): Promise<void> {
    // Đợi lần gia hạn đang chạy, để máy chủ hủy đúng phiên mới nhất.
    await this.#refreshing?.catch(() => false);
    await send('POST', '/auth/logout');
    this.#generation += 1;
    ownerDevice.forget();
    this.state.set({ status: 'signed-out', accessToken: null });
  }

  #open({ data: { accessToken, username } }: { data: Session }): void {
    ownerDevice.remember();
    this.state.set({ status: 'signed-in', accessToken, username });
  }

  async #refresh(): Promise<boolean> {
    const generation = this.#generation;
    try {
      const renewed = await send<{ data: Session }>('POST', '/auth/refresh');
      if (generation !== this.#generation) return false;
      this.#open(renewed);
      return true;
    } catch (error) {
      if (!isApiError(error, 'UNAUTHENTICATED')) throw error;
      if (generation !== this.#generation) return false;
      const wasInUse = ['signed-in', 'expired'].includes(this.state.get().status);
      this.state.set({ status: wasInUse ? 'expired' : 'signed-out', accessToken: null });
      return false;
    }
  }
}

export const session = new SessionStore();

/** Xin mã của lớp thứ hai qua email, trong lúc chưa đăng nhập. */
export const requestEmailCode = (credentials: EmailCodeInput) =>
  send<undefined>('POST', '/auth/email-code', { body: credentials });
