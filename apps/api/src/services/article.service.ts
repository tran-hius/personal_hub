import type {
  AdminArticle,
  ArticleListItem,
  ArticleType,
  ListArticlesQuery,
  UpdateArticleInput,
} from '@personal-hub/shared';
import {
  assertNotInTrash,
  createArticle,
  editArticle,
  isPublic,
  type Article,
} from '../entities/article.ts';
import { isExpired } from '../entities/article-lifecycle.ts';
import type { ArticleQueries } from '../interfaces/article-queries.ts';
import type { PageOf } from '../interfaces/paging.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import type { TopicRepository } from '../interfaces/topic-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';
import type { ArticleChangeService } from './article-change.service.ts';
import type { ArticleSlugService } from './article-slug.service.ts';
import type { ArticleViewService } from './article-view.service.ts';
import type { MediaLinkService } from './media-link.service.ts';
import type { PublishCheckService } from './publish-check.service.ts';
import type { RevisionService } from './revision.service.ts';

type Dependencies = {
  articles: ArticleRepository;
  queries: ArticleQueries;
  topics: TopicRepository;
  changes: ArticleChangeService;
  slugs: ArticleSlugService;
  mediaLinks: MediaLinkService;
  publishCheck: PublishCheckService;
  revisions: RevisionService;
  view: ArticleViewService;
  clock: Clock;
};

/** Viết bài: tạo, đọc, sửa. */
export class ArticleService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async list({ page, pageSize, ...filter }: ListArticlesQuery): Promise<PageOf<ArticleListItem>> {
    const { queries, view } = this.#dependencies;
    const { items, total } = await queries.listActive(filter, { page, pageSize });
    return { items: await view.listItems(items), total };
  }

  async get(id: string): Promise<AdminArticle> {
    return this.#dependencies.view.detail(await this.assertEditable(id));
  }

  /** Bài còn đó và không nằm trong thùng rác. */
  async assertEditable(id: string): Promise<Article> {
    const { articles, clock } = this.#dependencies;
    const article = await articles.find(id);
    if (!article || isExpired(article, clock())) throw new AppError('NOT_FOUND');
    assertNotInTrash(article);
    return article;
  }

  async create(type: ArticleType): Promise<AdminArticle> {
    const { articles, view, clock } = this.#dependencies;
    const now = clock();
    const article = createArticle(createId(now), type, now);
    await articles.insert(article);
    return view.detail(article);
  }

  async update(id: string, { version, ...input }: UpdateArticleInput): Promise<AdminArticle> {
    const { changes, publishCheck, revisions, view, clock } = this.#dependencies;
    const article = await changes.apply({ id, version }, async (current, transaction) => {
      assertNotInTrash(current);
      await this.#assertTopicsExist(input.topicIds, transaction);
      const edit = { ...input, ...(await this.#derivedFields(current, input, transaction)) };
      const next = editArticle(current, edit, clock());
      if (isPublic(next)) publishCheck.assertPublishable(next);
      await revisions.keep(current, next, transaction);
      return next;
    });
    return view.detail(article);
  }

  /** Các trường đi theo những gì vừa sửa: slug theo tiêu đề, danh sách ảnh theo nội dung và ảnh bìa. */
  async #derivedFields(
    current: Article,
    input: Omit<UpdateArticleInput, 'version'>,
    transaction: Transaction,
  ): Promise<Pick<Article, 'slug' | 'mediaIds'>> {
    const { slugs, mediaLinks } = this.#dependencies;
    const { title, content, references, coverMediaId } = { ...current, ...input };
    const slug = input.slug ?? (await slugs.forTitle(current, title, transaction));
    const texts = [content, ...references.flatMap(({ url }) => url ?? [])];
    const previousIds = current.mediaIds;
    const mediaIds = await mediaLinks.link({ texts, coverMediaId, previousIds }, transaction);
    return { slug, mediaIds };
  }

  async #assertTopicsExist(topicIds: string[] = [], transaction: Transaction): Promise<void> {
    if (topicIds.length === 0) return;
    const known = new Set((await this.#dependencies.topics.list(transaction)).map(({ id }) => id));
    if (!topicIds.every((id) => known.has(id)))
      throw new AppError('VALIDATION_FAILED', [{ field: 'topicIds', issue: 'INVALID_VALUE' }]);
  }
}
