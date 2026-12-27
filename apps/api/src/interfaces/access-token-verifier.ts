/** `sessionId` là `null` với token cấp trước khi token có mã phiên. */
export type VerifiedToken = { sessionId: string | null };

export interface AccessTokenVerifier {
  /** `null` khi token sai hoặc hết hạn. */
  verify(token: string): Promise<VerifiedToken | null>;
}
