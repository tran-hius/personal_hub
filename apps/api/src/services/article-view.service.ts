import type { AdminArticle, ArticleListItem, TrashItem } from '@personal-hub/shared';
import type { Article, ArticleHeader, Trashed } from '../entities/article.ts';
import { isActive } from '../entities/media.ts';
import type { MediaRepository } from '../interfaces/media-repository.ts';
import type { TopicRepository } from '../interfaces/topic-repository.ts';
import { toMediaView } from './media.service.ts';

const iso = (date: Date | null) => date?.toISOString() ?? null;

function toListItem(article: ArticleHeader, topicNames: Map<string, string>): ArticleListItem {
  const { id, type, status, slug, title, isReady, version } = article;
  return {
    id,
    type,
    status,
    slug,
    title,
    isReady,
    version,
    // Chủ đề vừa bị xóa ở nơi khác thì không có tên, bỏ qua.
    topics: article.topicIds.flatMap((topicId) => {
      const name = topicNames.get(topicId);
      return name === undefined ? [] : [{ id: topicId, name }];
    }),
    pinned: article.pinnedAt !== null,
    publishedAt: iso(article.publishedAt),
    updatedAt: article.updatedAt.toISOString(),
  };
}

export const toTrashItem = (article: Trashed<ArticleHeader>): TrashItem => ({
  id: article.id,
  type: article.type,
  title: article.title,
  version: article.version,
  deletedAt: article.deletedAt.toISOString(),
  purgeAt: article.purgeAt.toISOString(),
});

/** Bài như trang quản trị cần thấy: có tên chủ đề và ảnh bìa thay cho mã. */
export class ArticleViewService {
  readonly #topics: TopicRepository;
  readonly #media: MediaRepository;

  constructor(topics: TopicRepository, media: MediaRepository) {
    this.#topics = topics;
    this.#media = media;
  }

  async listItems(articles: ArticleHeader[]): Promise<ArticleListItem[]> {
    const topicNames = await this.#topicNames();
    return articles.map((article) => toListItem(article, topicNames));
  }

  async detail(article: Article): Promise<AdminArticle> {
    const { excerpt, content, coverMediaId, references } = article;
    const [cover] = coverMediaId === null ? [] : await this.#media.findMany([coverMediaId]);
    return {
      ...toListItem(article, await this.#topicNames()),
      excerpt,
      content,
      cover: cover && isActive(cover) ? toMediaView(cover) : null,
      references,
      slugLocked: article.publishedAt !== null,
      contentUpdatedAt: article.contentUpdatedAt.toISOString(),
      createdAt: article.createdAt.toISOString(),
    };
  }

  async #topicNames(): Promise<Map<string, string>> {
    return new Map((await this.#topics.list()).map(({ id, name }) => [id, name]));
  }
}
