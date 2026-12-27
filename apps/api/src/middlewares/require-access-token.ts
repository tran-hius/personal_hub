import type { RequestHandler, Response } from 'express';
import type { AccessTokenVerifier } from '../interfaces/access-token-verifier.ts';
import { AppError } from '../utils/app-error.ts';

export const sessionIdOf = (res: Response) => res.locals.sessionId as string | null;

const BEARER = /^Bearer (\S+)$/;

export function requireAccessToken(accessTokens: AccessTokenVerifier): RequestHandler {
  return async (req, res, next) => {
    const [, token] = BEARER.exec(req.get('Authorization') ?? '') ?? [];
    const verified = token === undefined ? null : await accessTokens.verify(token);
    if (!verified) throw new AppError('UNAUTHENTICATED');
    res.locals.sessionId = verified.sessionId;
    next();
  };
}
