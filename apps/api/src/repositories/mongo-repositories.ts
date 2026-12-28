import type { Db, MongoClient } from 'mongodb';
import type { Repositories } from '../interfaces/repositories.ts';
import { MongoAdminRepository } from './mongo-admin-repository.ts';
import { MongoArticleQueries } from './mongo-article-queries.ts';
import { MongoArticleRepository } from './mongo-article-repository.ts';
import { MongoAssistantConfigRepository } from './mongo-assistant-config-repository.ts';
import { MongoAuditLogRepository } from './mongo-audit-log-repository.ts';
import { MongoAuthAttemptRepository } from './mongo-auth-attempt-repository.ts';
import { MongoEmailCodeRepository } from './mongo-email-code-repository.ts';
import { MongoGlossaryRepository } from './mongo-glossary-repository.ts';
import { MongoIdeaRepository } from './mongo-idea-repository.ts';
import { MongoKnownDeviceRepository } from './mongo-known-device-repository.ts';
import { MongoMediaQueries } from './mongo-media-queries.ts';
import { MongoMediaRepository } from './mongo-media-repository.ts';
import { MongoRefreshTokenRepository } from './mongo-refresh-token-repository.ts';
import { MongoRevisionRepository } from './mongo-revision-repository.ts';
import { MongoSecurityAlertRepository } from './mongo-security-alert-repository.ts';
import { MongoSecurityCountRepository } from './mongo-security-count-repository.ts';
import { MongoSeriesRepository } from './mongo-series-repository.ts';
import { MongoSettingsRepository } from './mongo-settings-repository.ts';
import { MongoTopicRepository } from './mongo-topic-repository.ts';
import { MongoTransactionRunner } from './mongo-transaction-runner.ts';
import { MongoViewRepository } from './mongo-view-repository.ts';

export function createMongoRepositories(client: MongoClient, db: Db): Repositories {
  return {
    admins: new MongoAdminRepository(db),
    articles: new MongoArticleRepository(db),
    articleQueries: new MongoArticleQueries(db),
    assistantConfig: new MongoAssistantConfigRepository(db),
    auditLogs: new MongoAuditLogRepository(db),
    authAttempts: new MongoAuthAttemptRepository(db),
    emailCodes: new MongoEmailCodeRepository(db),
    glossary: new MongoGlossaryRepository(db),
    ideas: new MongoIdeaRepository(db),
    knownDevices: new MongoKnownDeviceRepository(db),
    media: new MongoMediaRepository(db),
    mediaQueries: new MongoMediaQueries(db),
    refreshTokens: new MongoRefreshTokenRepository(db),
    revisions: new MongoRevisionRepository(db),
    securityAlerts: new MongoSecurityAlertRepository(db),
    securityCounts: new MongoSecurityCountRepository(db),
    series: new MongoSeriesRepository(db),
    settings: new MongoSettingsRepository(db),
    topics: new MongoTopicRepository(db),
    transactions: new MongoTransactionRunner(client),
    views: new MongoViewRepository(db),
  };
}
