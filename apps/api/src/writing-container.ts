import type { Repositories } from './interfaces/repositories.ts';
import { ArticleCreationService } from './services/article-creation.service.ts';
import { ArticleFieldsService } from './services/article-fields.service.ts';
import { ArticleSlugService } from './services/article-slug.service.ts';
import { ArticleService } from './services/article.service.ts';
import { IdeaService } from './services/idea.service.ts';
import type { MediaLinkService } from './services/media-link.service.ts';
import type { PublishingService } from './services/publishing.service.ts';
import type { RevisionService } from './services/revision.service.ts';

type WritingRules = ConstructorParameters<typeof PublishingService>[0] & {
  mediaLinks: MediaLinkService;
  revisions: RevisionService;
};

/** Từ lúc có ý tưởng tới lúc sửa xong bài. */
export function createWritingServices(
  { articles, articleQueries: queries, ideas, topics, transactions }: Repositories,
  { mediaLinks, revisions, ...change }: WritingRules,
) {
  const { view, clock } = change;
  const fields = new ArticleFieldsService(new ArticleSlugService(articles), mediaLinks);
  const creation = new ArticleCreationService({ articles, fields, transactions, view, clock });
  return {
    articles: new ArticleService({ ...change, articles, queries, topics, fields, revisions }),
    creation,
    ideas: new IdeaService({ ideas, creation, transactions, clock }),
  };
}
