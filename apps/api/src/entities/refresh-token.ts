/** Token vừa được thay vẫn dùng được trong khoảng này, để mất mạng lúc gia hạn không làm bạn bị đăng xuất. */
const REUSE_GRACE_MS = 30_000;

type Fields = {
  tokenHash: string;
  /** Chung cho mọi token sinh ra từ một lần đăng nhập. */
  familyId: string;
  expiresAt: Date;
  /** Tên thiết bị và lúc đăng nhập, chung cho cả chuỗi. Phiên cũ không có hai trường này. */
  device?: string | null;
  startedAt?: Date | null;
  usedAt?: Date | null;
  revokedAt?: Date | null;
};

export type RefreshTokenStatus = 'usable' | 'reused' | 'invalid';

export class RefreshToken {
  readonly tokenHash: string;
  readonly familyId: string;
  readonly expiresAt: Date;
  readonly device: string | null;
  readonly startedAt: Date | null;
  readonly usedAt: Date | null;
  readonly revokedAt: Date | null;

  constructor(fields: Fields) {
    this.tokenHash = fields.tokenHash;
    this.familyId = fields.familyId;
    this.expiresAt = fields.expiresAt;
    this.device = fields.device ?? null;
    this.startedAt = fields.startedAt ?? null;
    this.usedAt = fields.usedAt ?? null;
    this.revokedAt = fields.revokedAt ?? null;
  }

  with(change: Partial<Fields>): RefreshToken {
    return new RefreshToken({ ...this, ...change });
  }

  /** `reused`: token đã được thay từ lâu mà xuất hiện lại, có thể đã bị lộ. */
  statusAt(now: Date): RefreshTokenStatus {
    if (this.revokedAt || this.expiresAt <= now) return 'invalid';
    if (this.usedAt && now.getTime() - this.usedAt.getTime() > REUSE_GRACE_MS) return 'reused';
    return 'usable';
  }
}
