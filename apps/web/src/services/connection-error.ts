/** Không tới được API: mất mạng, hoặc máy chủ miễn phí đang thức dậy. */
export class ConnectionError extends Error {
  override readonly name = 'ConnectionError';

  constructor() {
    super("Can't reach the server. Check your connection and try again in a few minutes.");
  }
}
