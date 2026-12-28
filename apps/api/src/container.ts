import { createAccountServices, type AccountOptions } from './account-container.ts';
import type { DatabaseHealth } from './interfaces/database-health.ts';
import type { ImageStorage } from './interfaces/image-storage.ts';
import type { AiDefaults, LanguageModelProviders } from './interfaces/language-model.ts';
import type { Logger } from './interfaces/logger.ts';
import type { NewsSource, PageReader } from './interfaces/research.ts';
import type { SecurityEvents } from './interfaces/security-events.ts';
import type { SitePublisher } from './interfaces/site-publisher.ts';
import { ArticleChangeService } from './services/article-change.service.ts';
import { ArticlePurgeService } from './services/article-purge.service.ts';
import { ArticleViewService } from './services/article-view.service.ts';
import type { ArticleService } from './services/article.service.ts';
import { AssistantKeyService } from './services/assistant-key.service.ts';
import { AssistantService } from './services/assistant.service.ts';
import { CleanupService } from './services/cleanup.service.ts';
import { ContentChangeService } from './services/content-change.service.ts';
import { GlossaryService } from './services/glossary.service.ts';
import { HealthService } from './services/health.service.ts';
import { MediaLibraryService } from './services/media-library.service.ts';
import { MediaLinkService } from './services/media-link.service.ts';
import { MediaService } from './services/media.service.ts';
import { draftTool } from './services/news-writing/draft-tool.ts';
import { postTools } from './services/news-writing/post-tools.ts';
import { researchTools } from './services/news-writing/research-tools.ts';
import { skillTool } from './services/news-writing/skill-tool.ts';
import { Toolbox } from './services/news-writing/toolbox.ts';
import { PublicContentService } from './services/public-content.service.ts';
import { PublishCheckService } from './services/publish-check.service.ts';
import { PublishingService } from './services/publishing.service.ts';
import { RevisionService } from './services/revision.service.ts';
import { RewriteService } from './services/rewrite.service.ts';
import { SeriesService } from './services/series.service.ts';
import { SettingsService } from './services/settings.service.ts';
import { SiteBuildService } from './services/site-build.service.ts';
import { PluginService } from './services/plugin.service.ts';
import { SkillService } from './services/skill.service.ts';
import { SnapshotService } from './services/snapshot.service.ts';
import { StatsService } from './services/stats.service.ts';
import { TopicService } from './services/topic.service.ts';
import { TrashService } from './services/trash.service.ts';
import { createSecurityServices, type SecurityOptions } from './security-container.ts';
import { SecretBox } from './utils/secret-box.ts';
import { createWritingServices } from './writing-container.ts';

type ContainerOptions = AccountOptions &
  Pick<SecurityOptions, 'alerting'> & {
    databaseHealth: DatabaseHealth;
    storage: ImageStorage;
    publisher: SitePublisher;
    logger: Logger;
    assistant: {
      providers: LanguageModelProviders;
      defaults: AiDefaults;
      news: NewsSource;
      pages: PageReader;
    };
  };

type AccountServices = ReturnType<typeof createAccountServices>;
type ContentOptions = ContainerOptions & { events: SecurityEvents };

/** Các quy tắc mà nhiều service nội dung cùng dùng. */
function createContentRules(
  { repositories, clock, publisher, logger, events }: ContentOptions,
  audit: AccountServices['audit'],
) {
  const { articles, articleQueries, media, revisions, series, settings, transactions, views } =
    repositories;
  const siteBuild = new SiteBuildService({ settings, publisher, clock, logger, events });
  const contentChange = new ContentChangeService({ settings, transactions, siteBuild });
  const links = { media, articles: articleQueries, revisions, settings, clock };
  const mediaLinks = new MediaLinkService(links);
  return {
    siteBuild,
    contentChange,
    mediaLinks,
    changes: new ArticleChangeService({ articles, contentChange, audit, clock }),
    purger: new ArticlePurgeService({ articles, revisions, views, series, mediaLinks, audit }),
  };
}

function createContentServices(
  options: ContentOptions,
  {
    audit,
    passwordCheck,
    passwordGuard,
  }: Pick<AccountServices, 'audit' | 'passwordCheck' | 'passwordGuard'>,
) {
  const { repositories, clock, storage, logger, events } = options;
  const { articles, articleQueries: queries, media, settings, topics, transactions } = repositories;
  const { siteBuild, contentChange, mediaLinks, changes, purger } = createContentRules(
    options,
    audit,
  );
  const publishCheck = new PublishCheckService(storage);
  const view = new ArticleViewService(topics, media);
  const revisions = new RevisionService(repositories.revisions, clock);

  const change = { changes, publishCheck, view, clock };
  const removal = { purger, queries, transactions, clock };
  const cleaning = { articles, media, storage, mediaLinks, siteBuild, logger, events };
  return {
    siteBuild,
    revisions,
    ...createWritingServices(repositories, { ...change, mediaLinks, revisions }),
    publishing: new PublishingService(change),
    trash: new TrashService({ ...removal, changes, passwordCheck, passwordGuard, audit, view }),
    cleanup: new CleanupService({ ...removal, ...cleaning }),
    media: new MediaService({ media, storage, clock, logger }),
    mediaLibrary: new MediaLibraryService({
      media: repositories.mediaQueries,
      queries,
      settings,
      mediaLinks,
    }),
    ...createLayoutServices(options, { audit, contentChange, mediaLinks }),
  };
}

type LayoutRules = Pick<ReturnType<typeof createContentRules>, 'contentChange' | 'mediaLinks'> &
  Pick<AccountServices, 'audit'>;

/** Cách sắp xếp các bài và phần chung của website. */
function createLayoutServices(
  { repositories, clock }: ContainerOptions,
  { audit, contentChange, mediaLinks }: LayoutRules,
) {
  const { articles, articleQueries: queries, glossary, series, settings, topics } = repositories;
  const grouping = { articles, contentChange, audit, clock };
  return {
    topics: new TopicService({ ...grouping, topics, queries }),
    series: new SeriesService({ ...grouping, series }),
    glossary: new GlossaryService({ glossary, contentChange, clock }),
    settings: new SettingsService({ settings, mediaLinks, contentChange, clock }),
  };
}

type AssistantSources = { articles: ArticleService; publicContent: PublicContentService };

function createAssistant(
  { assistant, repositories, accessTokenSecret, clock, logger }: ContainerOptions,
  { articles, publicContent }: AssistantSources,
) {
  const { providers, defaults, news, pages } = assistant;
  const config = repositories.assistantConfig;
  const box = new SecretBox(accessTokenSecret, 'assistant-key');
  const assistantKey = new AssistantKeyService({ config, providers, box, defaults });
  const skills = new SkillService(config, clock);
  const plugins = new PluginService(config, clock);
  const tools = [
    ...researchTools(news, pages),
    ...postTools(articles, publicContent),
    skillTool(skills),
    draftTool(clock),
  ];
  const toolbox = new Toolbox(tools, logger);
  return {
    assistantKey,
    skills,
    plugins,
    rewrite: new RewriteService(logger),
    assistant: new AssistantService({ key: assistantKey, skills, toolbox, logger, clock }),
  };
}

/** Nơi duy nhất tạo service. Dùng chung cho máy chủ và test. */
export function createContainer(options: ContainerOptions) {
  const { repositories, clock } = options;
  const { articles, articleQueries: queries, views } = repositories;
  const securityServices = createSecurityServices(options);
  const events = securityServices.monitor;
  const accountServices = createAccountServices({
    ...options,
    events,
    mailer: options.alerting.sender,
  });
  const contentServices = createContentServices({ ...options, events }, accountServices);
  const publicContent = new PublicContentService(
    new SnapshotService({ ...repositories, queries, clock }),
  );
  return {
    ...securityServices,
    ...accountServices,
    ...contentServices,
    publicContent,
    ...createAssistant(options, { articles: contentServices.articles, publicContent }),
    stats: new StatsService({ views, queries, articles, clock }),
    health: new HealthService(options.databaseHealth),
  };
}

export type Container = ReturnType<typeof createContainer>;
