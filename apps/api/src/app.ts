import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Container } from './container.ts';
import { AccountController } from './controllers/account.controller.ts';
import { ActivityController } from './controllers/activity.controller.ts';
import { ArticleController } from './controllers/article.controller.ts';
import { AssistantController } from './controllers/assistant.controller.ts';
import { AiAccountController } from './controllers/ai-account.controller.ts';
import { showSettings } from './controllers/show-settings.ts';
import { WriterSkillController } from './controllers/writer-skill.controller.ts';
import { AuthController, DEVICE_COOKIE } from './controllers/auth.controller.ts';
import { CleanupController } from './controllers/cleanup.controller.ts';
import { GlossaryController } from './controllers/glossary.controller.ts';
import { HealthController } from './controllers/health.controller.ts';
import { IdeaController } from './controllers/idea.controller.ts';
import { MediaController } from './controllers/media.controller.ts';
import { PublicContentController } from './controllers/public-content.controller.ts';
import { PublishingController } from './controllers/publishing.controller.ts';
import { RevisionController } from './controllers/revision.controller.ts';
import { SecurityController } from './controllers/security.controller.ts';
import { SeriesController } from './controllers/series.controller.ts';
import { SettingsController } from './controllers/settings.controller.ts';
import { SiteBuildController } from './controllers/site-build.controller.ts';
import { StatsController } from './controllers/stats.controller.ts';
import { TopicController } from './controllers/topic.controller.ts';
import { TrashController } from './controllers/trash.controller.ts';
import type { Logger } from './interfaces/logger.ts';
import { allowDirectCalls } from './middlewares/allow-direct-calls.ts';
import { errorHandler } from './middlewares/error-handler.ts';
import { identifyClient, identifyDevice } from './middlewares/identify-client.ts';
import { noStore } from './middlewares/no-store.ts';
import { notFound } from './middlewares/not-found.ts';
import { rateLimits } from './middlewares/rate-limit.ts';
import { requestContext } from './middlewares/request-context.ts';
import { requireAccessToken } from './middlewares/require-access-token.ts';
import { requireKey } from './middlewares/require-key.ts';
import { requireOrigin } from './middlewares/require-origin.ts';
import { adminRoutes, type AdminControllers } from './routes/admin.routes.ts';
import { authRoutes } from './routes/auth.routes.ts';
import { healthRoutes } from './routes/health.routes.ts';
import { internalRoutes } from './routes/internal.routes.ts';
import { publicRoutes } from './routes/public.routes.ts';
import type { ClientIpHeader } from './types/client-ip-header.ts';
import type { Clock } from './types/clock.ts';

export type AppOptions = {
  logger: Logger;
  services: Container;
  clock: Clock;
  webOrigin: string;
  trustProxyHops: number;
  clientIpHeader: ClientIpHeader | null;
  cleanupKey: string | null;
  /** Chưa có thì ai cũng đọc được `/snapshot`, để lần đầu đưa lên không làm hỏng việc tạo trang. */
  buildKey: string | null;
};

function createSettingsControllers({ assistantKey: key, skills, plugins }: Container) {
  const show = showSettings({ key, skills, plugins });
  return {
    accounts: new AiAccountController(key, show),
    skills: new WriterSkillController(skills, plugins, show),
    show,
  };
}

const adminControllers = (services: Container): AdminControllers => ({
  articles: new ArticleController(services.articles, services.creation),
  ideas: new IdeaController(services.ideas),
  glossary: new GlossaryController(services.glossary),
  publishing: new PublishingController(services.publishing),
  trash: new TrashController(services.trash),
  topics: new TopicController(services.topics),
  series: new SeriesController(services.series),
  media: new MediaController(services.media, services.mediaLibrary),
  settings: new SettingsController(services.settings),
  siteBuild: new SiteBuildController(services.siteBuild),
  revisions: new RevisionController(services.articles, services.revisions),
  account: new AccountController(services),
  activity: new ActivityController(services.audit, services.deviceSessions),
  stats: new StatsController(services.stats),
  security: new SecurityController(services.security),
  assistant: new AssistantController(services),
  assistantSettings: createSettingsControllers(services),
});

/** Lắp middleware và route. Thứ tự quan trọng: mọi bước chặn đứng trước, từng route tự đọc body sau cùng. */
export function createApp({
  logger,
  services,
  clock,
  webOrigin,
  trustProxyHops,
  clientIpHeader,
  cleanupKey,
  buildKey,
}: AppOptions): Express {
  const app = express();
  app.set('trust proxy', trustProxyHops);

  app.use(requestContext(logger), identifyClient(clientIpHeader, services.monitor), helmet());
  // Đứng trước mọi bước chặn, để trang web đọc được cả lời báo lỗi.
  app.use(['/api/auth', '/api/admin', '/api/public'], allowDirectCalls(webOrigin));
  // Chặn trang lạ trước khi đếm, để trang lạ không dùng hết lượt gọi của chủ trang.
  app.use(
    '/api/auth',
    requireOrigin(webOrigin),
    cookieParser(),
    identifyDevice(DEVICE_COOKIE, (token) => services.devices.readSigned(token)),
  );
  app.use(rateLimits({ clock, events: services.monitor }));
  app.use(['/api/health', '/api/auth', '/api/admin', '/api/internal'], noStore);
  app.use('/api/admin', requireAccessToken(services.accessTokens));
  app.use('/api/internal', requireKey('X-Cleanup-Key', cleanupKey));
  if (buildKey !== null) app.use('/api/public/snapshot', requireKey('X-Build-Key', buildKey));

  app.use('/api/health', healthRoutes(new HealthController(services.health)));
  app.use('/api/auth', authRoutes(new AuthController(services.auth)));

  app.use(
    '/api/public',
    publicRoutes(
      new PublicContentController(services.publicContent),
      new StatsController(services.stats),
    ),
  );
  app.use('/api/admin', adminRoutes(adminControllers(services)));
  app.use('/api/internal', internalRoutes(new CleanupController(services.cleanup)));

  app.use(notFound, errorHandler(logger, services.monitor));
  return app;
}
