import type { EmailCodeInput, LoginInput } from '@personal-hub/shared';
import type { CookieOptions, Request, Response } from 'express';
import type { AuthService, SignedIn } from '../services/auth.service.ts';
import { KNOWN_DEVICE_SECONDS } from '../services/known-device.service.ts';
import { REFRESH_TOKEN_SECONDS } from '../services/session.service.ts';

const SESSION_COOKIE = 'refresh_token';
export const DEVICE_COOKIE = 'known_device';
const COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  path: '/api/auth',
};

/** `cookie-parser` có thể trả về object khi cookie viết theo dạng riêng của nó, nên phải kiểm tra kiểu. */
function cookieOf(req: Request, name: string): string | null {
  const { [name]: value } = req.cookies as Record<string, unknown>;
  return typeof value === 'string' && value !== '' ? value : null;
}

const tokensOf = (req: Request) => ({
  refreshToken: cookieOf(req, SESSION_COOKIE),
  deviceToken: cookieOf(req, DEVICE_COOKIE),
});

const clientOf = (req: Request, network: string) => ({
  network,
  deviceToken: tokensOf(req).deviceToken,
  userAgent: req.get('User-Agent'),
});

function sendSignedIn(res: Response, { session, refreshToken, deviceToken }: SignedIn): void {
  const lasting = (seconds: number) => ({ ...COOKIE_OPTIONS, maxAge: seconds * 1000 });
  res
    .cookie(SESSION_COOKIE, refreshToken, lasting(REFRESH_TOKEN_SECONDS))
    .cookie(DEVICE_COOKIE, deviceToken, lasting(KNOWN_DEVICE_SECONDS))
    .json({ data: session });
}

export class AuthController {
  readonly #authService: AuthService;

  constructor(authService: AuthService) {
    this.#authService = authService;
  }

  async login(
    { network, ...credentials }: LoginInput & { network: string },
    req: Request,
    res: Response,
  ): Promise<void> {
    sendSignedIn(res, await this.#authService.login(credentials, clientOf(req, network)));
  }

  async sendEmailCode(
    { network, ...credentials }: EmailCodeInput & { network: string },
    req: Request,
    res: Response,
  ): Promise<void> {
    await this.#authService.sendEmailCode(credentials, clientOf(req, network));
    res.status(204).end();
  }

  async refresh(req: Request, res: Response): Promise<void> {
    sendSignedIn(res, await this.#authService.refresh(tokensOf(req)));
  }

  /** Giữ lại mã thiết bị quen, vì đăng xuất không có nghĩa là máy này thành máy lạ. */
  async logout(req: Request, res: Response): Promise<void> {
    await this.#authService.logout(tokensOf(req).refreshToken);
    res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS).status(204).end();
  }
}
