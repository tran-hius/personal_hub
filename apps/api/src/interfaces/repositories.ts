import type { AdminRepository } from './admin-repository.ts';
import type { ArticleQueries } from './article-queries.ts';
import type { ArticleRepository } from './article-repository.ts';
import type { AssistantConfigRepository } from './assistant-config-repository.ts';
import type { AuditLogRepository } from './audit-log-repository.ts';
import type { AuthAttemptRepository } from './auth-attempt-repository.ts';
import type { KnownDeviceRepository } from './known-device-repository.ts';
import type { MediaQueries } from './media-queries.ts';
import type { MediaRepository } from './media-repository.ts';
import type { RefreshTokenRepository } from './refresh-token-repository.ts';
import type { RevisionRepository } from './revision-repository.ts';
import type { SeriesRepository } from './series-repository.ts';
import type { SettingsRepository } from './settings-repository.ts';
import type { TopicRepository } from './topic-repository.ts';
import type { TransactionRunner } from './transaction-runner.ts';
import type { ViewRepository } from './view-repository.ts';

/** Mọi thứ cần từ database, để lúc lắp ráp thay được cả bộ khi test. Service chỉ nhận phần nó dùng. */
export type Repositories = {
  admins: AdminRepository;
  articles: ArticleRepository;
  articleQueries: ArticleQueries;
  assistantConfig: AssistantConfigRepository;
  auditLogs: AuditLogRepository;
  authAttempts: AuthAttemptRepository;
  knownDevices: KnownDeviceRepository;
  media: MediaRepository;
  mediaQueries: MediaQueries;
  refreshTokens: RefreshTokenRepository;
  revisions: RevisionRepository;
  series: SeriesRepository;
  settings: SettingsRepository;
  topics: TopicRepository;
  transactions: TransactionRunner;
  views: ViewRepository;
};
