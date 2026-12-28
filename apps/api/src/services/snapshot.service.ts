import {
  SITE_NAME,
  type PublicArticle,
  type PublicSeries,
  type PublicTerm,
  type PublicTopic,
  type Snapshot,
} from '@personal-hub/shared';
import { readingMinutes } from '@personal-hub/shared/markdown';
import type { Article } from '../entities/article.ts';
import type { GlossaryTerm } from '../entities/glossary-term.ts';
import { isActive, type ActiveMedia } from '../entities/media.ts';
import type { Series } from '../entities/series.ts';
import type { Topic } from '../entities/topic.ts';
import type { ArticleQueries } from '../interfaces/article-queries.ts';
import type { GlossaryRepository } from '../interfaces/glossary-repository.ts';
import type { MediaRepository } from '../interfaces/media-repository.ts';
import type { SeriesRepository } from '../interfaces/series-repository.ts';
import type { SettingsRepository } from '../interfaces/settings-repository.ts';
import type { TopicRepository } from '../interfaces/topic-repository.ts';
import type { TransactionRunner } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { toSiteInfo } from './settings.service.ts';

type Dependencies = {
  queries: ArticleQueries;
  topics: TopicRepository;
  media: MediaRepository;
  series: SeriesRepository;
  glossary: GlossaryRepository;
  settings: SettingsRepository;
  transactions: TransactionRunner;
  clock: Clock;
};

function toImage(media: ActiveMedia | undefined): PublicArticle['cover'] {
  if (!media) return null;
  const { url, alt, width, height } = media;
  return { url, alt, width, height };
}

function toPublicArticle(
  article: Article,
  topics: Topic[],
  covers: Map<string, ActiveMedia>,
): PublicArticle {
  const { slug, type, title, excerpt, content, references, topicIds, publishedAt } = article;
  if (!publishedAt) throw new Error(`Bài ${article.id} đang đăng mà không có ngày đăng`);
  return {
    slug,
    type,
    title,
    excerpt,
    content,
    references,
    cover: toImage(covers.get(article.coverMediaId ?? '')),
    topics: topics
      .filter(({ id }) => topicIds.includes(id))
      .map((topic) => ({ slug: topic.slug, name: topic.name })),
    pinned: article.pinnedAt !== null,
    publishedAt: publishedAt.toISOString(),
    contentUpdatedAt: article.contentUpdatedAt.toISOString(),
    readingMinutes: readingMinutes(content),
  };
}

const toPublicTerm = ({ term, aliases, definition }: GlossaryTerm): PublicTerm => ({
  term,
  aliases,
  definition,
});

/** Chủ đề chưa có bài đăng nào thì không công khai, vì tên của nó có thể nói trước về bài chưa đăng. */
const toPublicTopics = (topics: Topic[], articles: Article[]): PublicTopic[] =>
  topics
    .map(({ id, slug, name }) => ({
      slug,
      name,
      articleCount: articles.filter(({ topicIds }) => topicIds.includes(id)).length,
    }))
    .filter(({ articleCount }) => articleCount > 0);

/** Chỉ gồm bài đã đăng. Chuỗi chưa có bài đăng nào thì không công khai, cùng lý do với chủ đề. */
function toPublicSeries(all: Series[], articles: Article[]): PublicSeries[] {
  const slugs = new Map(articles.map(({ id, slug }) => [id, slug]));
  return all
    .map(({ slug, name, description, articleIds }) => ({
      slug,
      name,
      description,
      articles: articleIds.flatMap((id) => slugs.get(id) ?? []),
    }))
    .filter((series) => series.articles.length > 0);
}

/**
 * Toàn bộ nội dung người đọc được thấy, tại đúng một phiên bản.
 *
 * Giữ trong bộ nhớ một bản cho tới khi `contentVersion` đổi. Mọi API công khai dùng chung bản này,
 * nên gọi dồn dập không làm database hay bộ nhớ quá tải.
 */
export class SnapshotService {
  readonly #dependencies: Dependencies;
  #cached: { version: number; snapshot: Promise<Snapshot> } | null = null;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async get(): Promise<Snapshot> {
    const { contentVersion: version } = await this.#dependencies.settings.find();
    // Giữ cả lần đọc đang chạy, để nhiều người gọi cùng lúc chỉ đọc database một lần.
    if (this.#cached?.version !== version) {
      const cached = { version, snapshot: this.#build() };
      this.#cached = cached;
      cached.snapshot.catch(() => {
        if (this.#cached === cached) this.#cached = null;
      });
    }
    return this.#cached.snapshot;
  }

  /** Đọc hết trong một transaction, để mọi phần cùng thuộc đúng một phiên bản nội dung. */
  #build(): Promise<Snapshot> {
    const { queries, topics, media, series, glossary, settings, transactions, clock } =
      this.#dependencies;
    return transactions.run(async (transaction) => {
      const { contentVersion, ...site } = await settings.find(transaction);
      const articles = await queries.listPublic(site.defaultSort, transaction);
      const allTopics = await topics.list(transaction);
      const coverIds = articles.flatMap(({ coverMediaId }) => coverMediaId ?? []);
      const found = await media.findMany([...new Set(coverIds)], transaction);
      const covers = new Map(found.filter(isActive).map((cover) => [cover.id, cover]));
      return {
        contentVersion,
        generatedAt: clock().toISOString(),
        articleCount: articles.length,
        site: { name: SITE_NAME, ...toSiteInfo(site) },
        topics: toPublicTopics(allTopics, articles),
        series: toPublicSeries(await series.list(transaction), articles),
        articles: articles.map((article) => toPublicArticle(article, allTopics, covers)),
        glossary: (await glossary.list(transaction)).map(toPublicTerm),
      };
    });
  }
}
