import type { SortMode } from '@personal-hub/shared';
import {
  isPublic,
  type Article,
  type ArticleHeader,
  type Trashed,
} from '../../src/entities/article.ts';
import { isExpired } from '../../src/entities/article-lifecycle.ts';
import type { ActiveFilter, ArticleQueries } from '../../src/interfaces/article-queries.ts';
import type { Page } from '../../src/interfaces/paging.ts';
import type { ArticleRepository } from '../../src/interfaces/article-repository.ts';
import { DuplicateKeyError } from '../../src/interfaces/duplicate-key-error.ts';
import type { Restorable } from './in-memory-repositories.ts';

type Compare = (a: Article, b: Article) => number;

const time = (date: Date | null) => date?.getTime() ?? 0;
const byIdDescending: Compare = (a, b) => (a.id < b.id ? 1 : -1);
const SORTS: Record<SortMode, Compare> = {
  newest: (a, b) => time(b.publishedAt) - time(a.publishedAt),
  oldest: (a, b) => time(a.publishedAt) - time(b.publishedAt),
  recently_updated: (a, b) => time(b.contentUpdatedAt) - time(a.contentUpdatedAt),
};

const matches =
  ({ status, type, topicId }: ActiveFilter) =>
  (article: Article) =>
    (status === undefined || article.status === status) &&
    (type === undefined || article.type === type) &&
    (topicId === undefined || article.topicIds.includes(topicId));

const HEAVY_FIELDS = ['content', 'references', 'mediaIds'];
const toHeader = (article: Article) =>
  Object.fromEntries(
    Object.entries(article).filter(([field]) => !HEAVY_FIELDS.includes(field)),
  ) as ArticleHeader;

export const pageOf = <T>(items: T[], { page, pageSize }: Page) => ({
  items: items.slice((page - 1) * pageSize, page * pageSize),
  total: items.length,
});

/** Bản giả của collection `articles`, dùng cho cả đọc ghi từng bài lẫn truy vấn danh sách. */
export class InMemoryArticles implements ArticleRepository, ArticleQueries, Restorable {
  #articles = new Map<string, Article>();

  snapshot = () => {
    const articles = new Map(this.#articles);
    return () => {
      this.#articles = articles;
    };
  };

  insert = (article: Article) => this.#store(article);

  find = (id: string) => Promise.resolve(this.#articles.get(id) ?? null);

  findHeaders = (ids: string[]) =>
    Promise.resolve(this.#filter(({ id }) => ids.includes(id)).map(toHeader));

  save = (article: Article, previousVersion: number) => {
    if (this.#articles.get(article.id)?.version !== previousVersion)
      return Promise.reject(new Error('Bài đã đổi phiên bản trong lúc lưu'));
    return this.#store(article);
  };

  delete = ({ id, version }: Article) => {
    if (this.#articles.get(id)?.version !== version)
      return Promise.reject(new Error('Bài đã đổi phiên bản trong lúc xóa'));
    this.#articles.delete(id);
    return Promise.resolve();
  };

  findSlugs = (base: string, exceptId: string) => {
    const pattern = new RegExp(`^${base}(-[0-9]+)?$`);
    const others = this.#filter(({ id, slug }) => id !== exceptId && pattern.test(slug));
    return Promise.resolve(others.map(({ slug }) => slug));
  };

  removeTopic = (topicId: string) => {
    for (const article of this.#filter(({ topicIds }) => topicIds.includes(topicId))) {
      const topicIds = article.topicIds.filter((id) => id !== topicId);
      this.#articles.set(article.id, { ...article, topicIds });
    }
    return Promise.resolve();
  };

  listActive = (filter: ActiveFilter, page: Page) => {
    const items = this.#filter((article) => !article.deletedAt && matches(filter)(article));
    items.sort((a, b) => time(b.updatedAt) - time(a.updatedAt) || byIdDescending(a, b));
    return Promise.resolve(pageOf(items, page));
  };

  listTrash = (now: Date, page: Page) => {
    const items = this.#filter((article) => !!article.deletedAt && !isExpired(article, now));
    items.sort((a, b) => time(a.purgeAt) - time(b.purgeAt) || byIdDescending(b, a));
    return Promise.resolve(pageOf(items as Trashed<Article>[], page));
  };

  listPublic = (sort: SortMode) =>
    Promise.resolve(
      this.#filter(isPublic).sort(
        (a, b) => time(b.pinnedAt) - time(a.pinnedAt) || SORTS[sort](a, b) || byIdDescending(a, b),
      ),
    );

  listExpiredIds = (now: Date, limit: number) => {
    const expired = this.#filter((article) => isExpired(article, now));
    return Promise.resolve(expired.slice(0, limit).map(({ id }) => id));
  };

  countByTopic = (now: Date) => {
    const counts = new Map<string, number>();
    const counted = this.#filter((article) => !isExpired(article, now));
    for (const topicId of counted.flatMap(({ topicIds }) => topicIds))
      counts.set(topicId, (counts.get(topicId) ?? 0) + 1);
    return Promise.resolve(counts);
  };

  findUsedMedia = (mediaIds: string[]) => {
    const used = new Set([...this.#articles.values()].flatMap((article) => article.mediaIds));
    return Promise.resolve(new Set(mediaIds.filter((id) => used.has(id))));
  };

  listMediaUsers = (mediaIds: string[]) => {
    const users = this.#filter((article) => article.mediaIds.some((id) => mediaIds.includes(id)));
    return Promise.resolve(
      users
        .sort((a, b) => byIdDescending(b, a))
        .map(({ id, title, mediaIds: used, deletedAt }) => ({
          id,
          title,
          mediaIds: used,
          deletedAt,
        })),
    );
  };

  findPublicId = (slug: string) => {
    const [found] = this.#filter((article) => isPublic(article) && article.slug === slug);
    return Promise.resolve(found?.id ?? null);
  };

  #filter(keep: (article: Article) => boolean): Article[] {
    return [...this.#articles.values()].filter(keep);
  }

  #store(article: Article): Promise<void> {
    if (this.#filter(({ id, slug }) => id !== article.id && slug === article.slug).length > 0)
      return Promise.reject(new DuplicateKeyError('slug'));
    this.#articles.set(article.id, article);
    return Promise.resolve();
  }
}
