import {
  InMemorySecurityAlertRepository,
  InMemorySecurityCountRepository,
} from './in-memory-security.ts';
import type {
  Admin,
  EmailCode,
  EmailCodeSlot,
  SignInRules,
  TwoFactor,
} from '../../src/entities/admin.ts';
import type { AuditEntry, SavedAuditEntry } from '../../src/entities/audit-entry.ts';
import type { RefreshToken } from '../../src/entities/refresh-token.ts';
import type { AdminRepository } from '../../src/interfaces/admin-repository.ts';
import type { AuditLogRepository } from '../../src/interfaces/audit-log-repository.ts';
import type { EmailCodeRepository } from '../../src/interfaces/email-code-repository.ts';
import type { KnownDevice } from '../../src/entities/known-device.ts';
import {
  STRIKE_MEMORY_MS,
  type AttemptPolicy,
  type AuthAttemptRepository,
} from '../../src/interfaces/auth-attempt-repository.ts';
import type { KnownDeviceRepository } from '../../src/interfaces/known-device-repository.ts';
import type { RefreshTokenRepository } from '../../src/interfaces/refresh-token-repository.ts';
import type { Page } from '../../src/interfaces/paging.ts';
import type { Transaction, TransactionRunner } from '../../src/interfaces/transaction-runner.ts';
import { createId } from '../../src/utils/create-id.ts';
import { InMemoryAssistantConfigRepository } from './in-memory-assistant.ts';
import { InMemoryArticles, pageOf } from './in-memory-articles.ts';
import { InMemoryRevisionRepository, InMemoryViewRepository } from './in-memory-insights.ts';
import {
  InMemoryGlossaryRepository,
  InMemoryIdeaRepository,
  InMemoryMediaRepository,
  InMemorySeriesRepository,
  InMemorySettingsRepository,
  InMemoryTopicRepository,
} from './in-memory-content.ts';

/** Repository tham gia transaction. `snapshot` trả về hàm đưa dữ liệu về như lúc gọi. */
export interface Restorable {
  snapshot(): () => void;
}

/** Bản giả của MongoDB cho unit test. Hành vi được đối chiếu với bản thật ở tests/contracts. */

export class InMemoryAdminRepository implements AdminRepository, Restorable {
  admin: Admin | null = null;

  snapshot = () => {
    const { admin } = this;
    return () => {
      this.admin = admin;
    };
  };

  find = () => Promise.resolve(this.admin);

  insert = (admin: Admin) => {
    if (this.admin) return Promise.reject(new Error('đã có tài khoản'));
    this.admin = admin;
    return Promise.resolve();
  };

  confirmUnchanged = ({ passwordHash, twoFactor }: SignInRules) =>
    Promise.resolve(
      this.admin?.passwordHash === passwordHash &&
        this.admin.twoFactor?.enabledAt.getTime() === twoFactor?.enabledAt.getTime(),
    );

  setTwoFactor = (twoFactor: TwoFactor | null) => {
    if (this.admin) this.admin = { ...this.admin, twoFactor };
    return Promise.resolve();
  };

  replaceRecoveryHashes = (recoveryHashes: string[]) => {
    const { twoFactor = null } = this.admin ?? {};
    return this.setTwoFactor(twoFactor && { ...twoFactor, recoveryHashes });
  };

  useStep = (step: number) => {
    const { twoFactor = null } = this.admin ?? {};
    if (!twoFactor || twoFactor.lastStep >= step) return Promise.resolve(false);
    void this.setTwoFactor({ ...twoFactor, lastStep: step });
    return Promise.resolve(true);
  };

  useRecoveryHash = (hash: string) => {
    const { twoFactor = null } = this.admin ?? {};
    if (!twoFactor?.recoveryHashes.includes(hash)) return Promise.resolve(false);
    const recoveryHashes = twoFactor.recoveryHashes.filter((saved) => saved !== hash);
    void this.setTwoFactor({ ...twoFactor, recoveryHashes });
    return Promise.resolve(true);
  };

  updatePasswordHash = (passwordHash: string, updatedAt: Date) => {
    if (this.admin) this.admin = { ...this.admin, passwordHash, updatedAt };
    return Promise.resolve();
  };
}

export class InMemoryEmailCodeRepository implements EmailCodeRepository {
  readonly codes = new Map<EmailCodeSlot, EmailCode>();

  save = (slot: EmailCodeSlot, code: EmailCode) => {
    this.codes.set(slot, code);
    return Promise.resolve();
  };

  use = (slot: EmailCodeSlot, hash: string, now: Date) => {
    const code = this.codes.get(slot);
    const isRight = code?.hash === hash && code.expiresAt > now;
    if (isRight) this.codes.delete(slot);
    return Promise.resolve(isRight);
  };
}

export class InMemoryRefreshTokenRepository implements RefreshTokenRepository, Restorable {
  tokens: RefreshToken[] = [];

  snapshot = () => {
    const tokens = [...this.tokens];
    return () => {
      this.tokens = tokens;
    };
  };

  insert = (token: RefreshToken) => {
    this.tokens.push(token);
    return Promise.resolve();
  };

  findByHash = (hash: string) =>
    Promise.resolve(this.tokens.find(({ tokenHash }) => tokenHash === hash) ?? null);

  markUsed = (hash: string, usedAt: Date) => {
    this.#update(({ tokenHash }) => tokenHash === hash, { usedAt });
    return Promise.resolve();
  };

  listValid = (now: Date) =>
    Promise.resolve(
      this.tokens.filter(({ revokedAt, expiresAt }) => !revokedAt && expiresAt > now),
    );

  revokeFamily = (familyId: string, revokedAt: Date) => {
    this.#update((token) => token.familyId === familyId, { revokedAt });
    return Promise.resolve();
  };

  revokeAll = (revokedAt: Date) => {
    this.#update(() => true, { revokedAt });
    return Promise.resolve();
  };

  #update(matches: (token: RefreshToken) => boolean, change: Partial<RefreshToken>) {
    this.tokens = this.tokens.map((token) => (matches(token) ? token.with(change) : token));
  }
}

type Attempts = { failures: number; resetAt: Date; strikes: number; expiresAt: Date };

export class InMemoryAuthAttemptRepository implements AuthAttemptRepository, Restorable {
  #attempts = new Map<string, Attempts>();

  snapshot = () => {
    const attempts = new Map(this.#attempts);
    return () => {
      this.#attempts = attempts;
    };
  };

  reserve = (key: string, now: Date, { limit, windowMs, blockMs }: AttemptPolicy) => {
    const saved = this.#attempts.get(key);
    const previous = saved && saved.resetAt > now ? saved.failures : 0;
    if (saved && previous >= limit)
      return Promise.resolve({ allowed: false as const, retryAt: saved.resetAt });

    const failures = previous + 1;
    const isBlocked = failures === limit;
    const strikes = saved && saved.expiresAt > now ? saved.strikes : 0;
    const wait = isBlocked ? (blockMs[strikes] ?? blockMs.at(-1) ?? 0) : windowMs;
    const resetAt = new Date(now.getTime() + wait);
    const total = isBlocked ? strikes + 1 : strikes;
    const expiresAt = new Date(resetAt.getTime() + (total > 0 ? STRIKE_MEMORY_MS : 0));
    this.#attempts.set(key, { failures, resetAt, strikes: total, expiresAt });
    return Promise.resolve({ allowed: true as const, attemptsLeft: limit - failures });
  };

  blockedUntil = (key: string, now: Date, limit: number) => {
    const saved = this.#attempts.get(key);
    const isBlocked = saved && saved.failures >= limit && saved.resetAt > now;
    return Promise.resolve(isBlocked ? saved.resetAt : null);
  };

  clear = (key: string) => {
    this.#attempts.delete(key);
    return Promise.resolve();
  };

  clearAll = () => {
    this.#attempts.clear();
    return Promise.resolve();
  };
}

export class InMemoryKnownDeviceRepository implements KnownDeviceRepository, Restorable {
  devices: KnownDevice[] = [];

  snapshot = () => {
    const { devices } = this;
    return () => {
      this.devices = devices;
    };
  };

  isKnown = (hash: string, now: Date) =>
    Promise.resolve(
      this.devices.some(({ tokenHash, expiresAt }) => tokenHash === hash && expiresAt > now),
    );

  save = (device: KnownDevice, keep: number) => {
    const others = this.devices.filter(({ tokenHash }) => tokenHash !== device.tokenHash);
    this.devices = [device, ...others]
      .sort((a, b) => b.lastUsedAt.getTime() - a.lastUsedAt.getTime())
      .slice(0, keep);
    return Promise.resolve();
  };

  clear = () => {
    this.devices = [];
    return Promise.resolve();
  };
}

export class InMemoryAuditLogRepository implements AuditLogRepository, Restorable {
  readonly entries: SavedAuditEntry[] = [];

  snapshot = () => {
    const { length } = this.entries;
    return () => {
      this.entries.length = length;
    };
  };

  insert = (entry: AuditEntry) => {
    this.entries.push({ ...entry, id: createId(entry.at) });
    return Promise.resolve();
  };

  list = (page: Page) => Promise.resolve(pageOf(this.entries.toReversed(), page));
}

/** Chạy lần lượt từng transaction, giống như MongoDB bắt bên xung đột chạy lại. Ném lỗi thì mọi thay đổi bị hủy. */
export class InMemoryTransactionRunner implements TransactionRunner {
  readonly #stores: Restorable[];
  #last: Promise<unknown> = Promise.resolve();

  constructor(stores: Restorable[]) {
    this.#stores = stores;
  }

  run = <T>(work: (transaction: Transaction) => Promise<T>): Promise<T> => {
    const result = this.#last.then(() => this.#attempt(work));
    this.#last = result.catch(() => undefined);
    return result;
  };

  async #attempt<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
    const restores = this.#stores.map((store) => store.snapshot());
    try {
      return await work({} as Transaction);
    } catch (error) {
      for (const restore of restores) restore();
      throw error;
    }
  }
}

export function createInMemoryRepositories() {
  const admins = new InMemoryAdminRepository();
  const refreshTokens = new InMemoryRefreshTokenRepository();
  const auditLogs = new InMemoryAuditLogRepository();
  const articles = new InMemoryArticles();
  const ideas = new InMemoryIdeaRepository();
  const glossary = new InMemoryGlossaryRepository();
  const topics = new InMemoryTopicRepository();
  const series = new InMemorySeriesRepository();
  const media = new InMemoryMediaRepository();
  const settings = new InMemorySettingsRepository();
  const revisions = new InMemoryRevisionRepository();
  const views = new InMemoryViewRepository();
  const authAttempts = new InMemoryAuthAttemptRepository();
  const knownDevices = new InMemoryKnownDeviceRepository();
  const accountStores = [admins, authAttempts, knownDevices, refreshTokens, auditLogs];
  const contentStores = [
    articles,
    ideas,
    glossary,
    topics,
    series,
    media,
    settings,
    revisions,
    views,
  ];
  return {
    admins,
    refreshTokens,
    authAttempts,
    knownDevices,
    auditLogs,
    emailCodes: new InMemoryEmailCodeRepository(),
    assistantConfig: new InMemoryAssistantConfigRepository(),
    articles,
    articleQueries: articles,
    ideas,
    glossary,
    topics,
    series,
    media,
    mediaQueries: media,
    securityAlerts: new InMemorySecurityAlertRepository(),
    securityCounts: new InMemorySecurityCountRepository(),
    settings,
    revisions,
    views,
    transactions: new InMemoryTransactionRunner([...accountStores, ...contentStores]),
  };
}
