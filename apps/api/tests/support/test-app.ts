import { createApp } from '../../src/app.ts';
import { createContainer } from '../../src/container.ts';
import type { LanguageModel, LanguageModelProviders } from '../../src/interfaces/language-model.ts';
import type { ClientIpHeader } from '../../src/types/client-ip-header.ts';
import { FakeLanguageModel, FakeProvider, FakeResearch } from './fake-assistant.ts';
import { FakeImageStorage, FakeSitePublisher } from './fake-services.ts';
import { createInMemoryRepositories } from './in-memory-repositories.ts';
import { FakeAlertSender } from './in-memory-security.ts';
import { captureLogs } from './log-capture.ts';

export const ORIGIN = 'http://localhost:5173';
export const USERNAME = 'hieu';
export const PASSWORD = 'mat khau rat dai';
export const CLEANUP_KEY = 'k'.repeat(43);
export const BUILD_KEY = 'b'.repeat(43);
export const START = new Date('2026-12-27T02:00:00.000Z');

type Options = {
  databaseIsUp?: boolean;
  trustProxyHops?: number;
  clientIpHeader?: ClientIpHeader | null;
  cleanupKey?: string | null;
  buildKey?: string | null;
  hasEmail?: boolean;
  model?: LanguageModel | null;
  aiProviders?: Partial<LanguageModelProviders>;
};

/** Ứng dụng thật với database giả và đồng hồ chỉnh được, để không phải đợi 15 phút hay 7 ngày. */
export function createTestApp({
  databaseIsUp = true,
  trustProxyHops = 0,
  clientIpHeader = null,
  cleanupKey = CLEANUP_KEY,
  buildKey = null,
  hasEmail = true,
  model = null,
  aiProviders,
}: Options = {}) {
  const logs = captureLogs();
  const repositories = createInMemoryRepositories();
  const storage = new FakeImageStorage();
  const publisher = new FakeSitePublisher();
  const alertSender = new FakeAlertSender();
  const research = new FakeResearch();
  const provider = new FakeProvider(model ?? new FakeLanguageModel());
  const claudeProvider = new FakeProvider(model ?? new FakeLanguageModel());
  let now = START;

  const services = createContainer({
    repositories,
    clock: () => now,
    accessTokenSecret: 's'.repeat(64),
    databaseHealth: { isReachable: () => Promise.resolve(databaseIsUp) },
    storage,
    publisher,
    logger: logs.logger,
    alerting: { sender: hasEmail ? alertSender : null, siteUrl: ORIGIN },
    assistant: {
      providers: { gemini: provider, claude: claudeProvider, ...aiProviders },
      defaults: {
        gemini: { apiKey: model && 'khoa-trong-env', model: 'model-trong-env' },
        claude: { apiKey: null, model: 'claude-mac-dinh' },
      },
      news: research,
      pages: research,
    },
  });
  void services.settings.initialize(); // Bản giả chạy xong ngay, không cần đợi.
  const app = createApp({
    logger: logs.logger,
    services,
    clock: () => now,
    webOrigin: ORIGIN,
    trustProxyHops,
    clientIpHeader,
    cleanupKey,
    buildKey,
  });

  return {
    app,
    logs,
    repositories,
    services,
    storage,
    publisher,
    alertSender,
    research,
    provider,
    claudeProvider,
    now: () => now,
    advance: (milliseconds: number) => {
      now = new Date(now.getTime() + milliseconds);
    },
  };
}
