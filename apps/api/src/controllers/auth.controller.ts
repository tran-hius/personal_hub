import type { LoginInput } from '@personal-hub/shared';
import type { CookieOptions, Request, Response } from 'express';
import type { AuthService, SignedIn } from '../services/auth.service.ts';
import { REFRESH_TOKEN_SECONDS } from '../services/session.service.ts';

const COOKIE_NAME = 'refresh_token';
const COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  path: '/api/auth',
};

/** `cookie-parser` có thể trả về object khi cookie viết theo dạng riêng của nó, nên phải kiểm tra kiểu. */
function refreshTokenOf(req: Request): string | null {
  const { [COOKIE_NAME]: value } = req.cookies as Record<string, unknown>;
  return typeof value === 'string' && value !== '' ? value : null;
}

function sendSignedIn(res: Response, { session, refreshToken }: SignedIn): void {
  res
    .cookie(COOKIE_NAME, refreshToken, { ...COOKIE_OPTIONS, maxAge: REFRESH_TOKEN_SECONDS * 1000 })
    .json({ data: session });
}

export class AuthController {
  readonly #authService: AuthService;

  constructor(authService: AuthService) {
    this.#authService = authService;
  }

  async login(credentials: LoginInput, req: Request, res: Response): Promise<void> {
    sendSignedIn(
      res,
      await this.#authService.login(credentials, { ip: req.ip, userAgent: req.get('User-Agent') }),
    );
  }

  async refresh(req: Request, res: Response): Promise<void> {
    sendSignedIn(res, await this.#authService.refresh(refreshTokenOf(req)));
  }

  async logout(req: Request, res: Response): Promise<void> {
    await this.#authService.logout(refreshTokenOf(req));
    res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS).status(204).end();
  }
}
