import { SignJWT, jwtVerify } from 'jose';
import type { AccessTokenVerifier, VerifiedToken } from '../interfaces/access-token-verifier.ts';
import type { Clock } from '../types/clock.ts';

const ALGORITHM = 'HS256';
const CLAIMS = { issuer: 'personal-hub', audience: 'admin', subject: 'owner' };
export const ACCESS_TOKEN_SECONDS = 15 * 60;

export class AccessTokenService implements AccessTokenVerifier {
  readonly #key: Uint8Array;
  readonly #clock: Clock;

  constructor(secret: string, clock: Clock) {
    this.#key = new TextEncoder().encode(secret);
    this.#clock = clock;
  }

  /** `sessionId` để trang quản trị biết phiên nào là phiên đang dùng. */
  issue(sessionId?: string): Promise<string> {
    const issuedAt = Math.floor(this.#clock().getTime() / 1000);
    return new SignJWT(sessionId === undefined ? {} : { sid: sessionId })
      .setProtectedHeader({ alg: ALGORITHM })
      .setIssuer(CLAIMS.issuer)
      .setAudience(CLAIMS.audience)
      .setSubject(CLAIMS.subject)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + ACCESS_TOKEN_SECONDS)
      .sign(this.#key);
  }

  async verify(token: string): Promise<VerifiedToken | null> {
    try {
      const { payload } = await jwtVerify(token, this.#key, {
        ...CLAIMS,
        algorithms: [ALGORITHM],
        requiredClaims: ['exp'],
        currentDate: this.#clock(),
      });
      return { sessionId: typeof payload.sid === 'string' ? payload.sid : null };
    } catch {
      return null;
    }
  }
}
