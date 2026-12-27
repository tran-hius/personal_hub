import type { Admin } from '../../src/entities/admin.ts';
import type { AuditEntry, SavedAuditEntry } from '../../src/entities/audit-entry.ts';
import type { RefreshToken } from '../../src/entities/refresh-token.ts';
import type { AdminRepository } from '../../src/interfaces/admin-repository.ts';
import type { AuditLogRepository } from '../../src/interfaces/audit-log-repository.ts';
import type {
  AttemptPolicy,
  AuthAttemptRepository,
} from '../../src/interfaces/auth-attempt-repository.ts';
import type { RefreshTokenRepository } from '../../src/interfaces/refresh-token-repository.ts';
import type { Page } from '../../src/interfaces/paging.ts';
import type { Transaction, TransactionRunner } from '../../src/interfaces/transaction-runner.ts';
import { createId } from '../../src/utils/create-id.ts';
import { InMemoryAssistantConfigRepository } from './in-memory-assistant.ts';
import { InMemoryArticles, pageOf } from './in-memory-articles.ts';
import { InMemoryRevisionRepository, InMemoryViewRepository } from './in-memory-insights.ts';
import {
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

  confirmPasswordHash = (passwordHash: string) =>
    Promise.resolve(this.admin?.passwordHash === passwordHash);

  updatePasswordHash = (passwordHash: string, updatedAt: Date) => {
    if (this.admin) this.admin = { ...this.admin, passwordHash, updatedAt };
    return Promise.resolve();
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

export class InMemoryAuthAttemptRepository implements AuthAttemptRepository {
  readonly #attempts = new Map<string, { count: number; expiresAt: Date }>();

  reserve = (key: string, now: Date, { limit, windowMs }: AttemptPolicy) => {
    const saved = this.#attempts.get(key);
    const current = saved && saved.expiresAt > now ? saved : { count: 0, expiresAt: now };
    if (current.count >= limit)
      return Promise.resolve({ allowed: false as const, retryAt: current.expiresAt });

    const count = current.count + 1;
    this.#attempts.set(key, { count, expiresAt: new Date(now.getTime() + windowMs) });
    return Promise.resolve({ allowed: true as const, attemptsLeft: limit - count });
  };

  clear = (key: string) => {
    this.#attempts.delete(key);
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
  const topics = new InMemoryTopicRepository();
  const series = new InMemorySeriesRepository();
  const media = new InMemoryMediaRepository();
  const settings = new InMemorySettingsRepository();
  const revisions = new InMemoryRevisionRepository();
  const views = new InMemoryViewRepository();
  const accountStores = [admins, refreshTokens, auditLogs];
  const contentStores = [articles, topics, series, media, settings, revisions, views];
  return {
    admins,
    refreshTokens,
    authAttempts: new InMemoryAuthAttemptRepository(),
    auditLogs,
    assistantConfig: new InMemoryAssistantConfigRepository(),
    articles,
    articleQueries: articles,
    topics,
    series,
    media,
    mediaQueries: media,
    settings,
    revisions,
    views,
    transactions: new InMemoryTransactionRunner([...accountStores, ...contentStores]),
  };
}
