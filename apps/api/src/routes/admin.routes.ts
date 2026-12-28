import { Router } from 'express';
import type { AccountController } from '../controllers/account.controller.ts';
import type { ActivityController } from '../controllers/activity.controller.ts';
import type { ArticleController } from '../controllers/article.controller.ts';
import type { AssistantController } from '../controllers/assistant.controller.ts';
import type { MediaController } from '../controllers/media.controller.ts';
import type { PublishingController } from '../controllers/publishing.controller.ts';
import type { RevisionController } from '../controllers/revision.controller.ts';
import type { SecurityController } from '../controllers/security.controller.ts';
import type { SeriesController } from '../controllers/series.controller.ts';
import type { SettingsController } from '../controllers/settings.controller.ts';
import type { SiteBuildController } from '../controllers/site-build.controller.ts';
import type { StatsController } from '../controllers/stats.controller.ts';
import type { TopicController } from '../controllers/topic.controller.ts';
import type { TrashController } from '../controllers/trash.controller.ts';
import { accountRoutes } from './account.routes.ts';
import { activityRoutes } from './activity.routes.ts';
import { articleRoutes } from './article.routes.ts';
import { assistantRoutes } from './assistant.routes.ts';
import { assistantSettingsRoutes, type SettingsControllers } from './assistant-settings.routes.ts';
import { mediaRoutes } from './media.routes.ts';
import { publishingRoutes } from './publishing.routes.ts';
import { revisionRoutes } from './revision.routes.ts';
import { securityRoutes } from './security.routes.ts';
import { seriesRoutes } from './series.routes.ts';
import { settingsRoutes } from './settings.routes.ts';
import { siteBuildRoutes } from './site-build.routes.ts';
import { topicRoutes } from './topic.routes.ts';
import { trashRoutes } from './trash.routes.ts';

export type AdminControllers = {
  articles: ArticleController;
  publishing: PublishingController;
  trash: TrashController;
  topics: TopicController;
  series: SeriesController;
  media: MediaController;
  settings: SettingsController;
  siteBuild: SiteBuildController;
  revisions: RevisionController;
  account: AccountController;
  activity: ActivityController;
  stats: StatsController;
  security: SecurityController;
  assistant: AssistantController;
  assistantSettings: SettingsControllers;
};

/** Mọi đường dẫn ở đây nằm sau bước kiểm tra access token trong `app.ts`. */
export function adminRoutes(controllers: AdminControllers): Router {
  const router = Router();
  router.use('/articles', articleRoutes(controllers.articles));
  router.use('/articles', publishingRoutes(controllers.publishing, controllers.trash));
  router.use('/articles', revisionRoutes(controllers.revisions));
  router.use('/trash', trashRoutes(controllers.trash));
  router.use('/topics', topicRoutes(controllers.topics));
  router.use('/series', seriesRoutes(controllers.series));
  router.use('/media', mediaRoutes(controllers.media));
  router.use('/settings', settingsRoutes(controllers.settings));
  router.use('/site-build', siteBuildRoutes(controllers.siteBuild));
  router.use('/account', accountRoutes(controllers.account));
  router.use('/security', securityRoutes(controllers.security));
  router.use('/assistant/settings', assistantSettingsRoutes(controllers.assistantSettings));
  router.use('/assistant', assistantRoutes(controllers.assistant));
  router.use(activityRoutes(controllers.activity, controllers.stats));
  return router;
}
