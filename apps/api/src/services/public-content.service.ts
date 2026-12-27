import type {
  ArticleSummary,
  ListPublicArticlesQuery,
  PublicArticle,
  PublicTopic,
  SiteInfo,
  Snapshot,
} from '@personal-hub/shared';
import type { PageOf } from '../interfaces/paging.ts';
import { AppError } from '../utils/app-error.ts';
import type { SnapshotService } from './snapshot.service.ts';

/** Bỏ nội dung và nguồn, vì danh sách không cần mà chúng rất nặng. */
const toSummary = (article: PublicArticle): ArticleSummary => ({
  slug: article.slug,
  type: article.type,
  title: article.title,
  excerpt: article.excerpt,
  cover: article.cover,
  topics: article.topics,
  pinned: article.pinned,
  publishedAt: article.publishedAt,
  contentUpdatedAt: article.contentUpdatedAt,
  readingMinutes: article.readingMinutes,
});

/** Trả lời người đọc từ bản nội dung công khai, nên bài nháp không thể lọt ra vì quên điều kiện lọc. */
export class PublicContentService {
  readonly #snapshots: SnapshotService;

  constructor(snapshots: SnapshotService) {
    this.#snapshots = snapshots;
  }

  getSnapshot(): Promise<Snapshot> {
    return this.#snapshots.get();
  }

  async listArticles(query: ListPublicArticlesQuery): Promise<PageOf<ArticleSummary>> {
    const { page, pageSize, type, topic } = query;
    const { articles } = await this.#snapshots.get();
    const matching = articles.filter(
      (article) =>
        (type === undefined || article.type === type) &&
        (topic === undefined || article.topics.some(({ slug }) => slug === topic)),
    );
    const items = matching.slice((page - 1) * pageSize, page * pageSize).map(toSummary);
    return { items, total: matching.length };
  }

  async getArticle(slug: string): Promise<PublicArticle> {
    const { articles } = await this.#snapshots.get();
    const article = articles.find((candidate) => candidate.slug === slug);
    if (!article) throw new AppError('NOT_FOUND');
    return article;
  }

  async listTopics(): Promise<PublicTopic[]> {
    return (await this.#snapshots.get()).topics;
  }

  async getSite(): Promise<SiteInfo> {
    return (await this.#snapshots.get()).site;
  }
}
