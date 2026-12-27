import { isDeepStrictEqual } from 'node:util';
import type { AdminSeries, UpdateSeriesInput } from '@personal-hub/shared';
import type { ArticleHeader } from '../entities/article.ts';
import { isExpired } from '../entities/article-lifecycle.ts';
import type { Series } from '../entities/series.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import { DuplicateKeyError } from '../interfaces/duplicate-key-error.ts';
import type { SeriesRepository } from '../interfaces/series-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';
import { uniqueSlug } from '../utils/unique-slug.ts';
import type { AuditService } from './audit.service.ts';
import type { ContentChangeService } from './content-change.service.ts';

type Dependencies = {
  series: SeriesRepository;
  articles: ArticleRepository;
  contentChange: ContentChangeService;
  audit: AuditService;
  clock: Clock;
};

function requireSeries(all: Series[], id: string): Series {
  const series = all.find((candidate) => candidate.id === id);
  if (!series) throw new AppError('NOT_FOUND');
  return series;
}

function toView(series: Series, headers: Map<string, ArticleHeader>): AdminSeries {
  const { id, slug, name, description, version, articleIds } = series;
  const articles = articleIds.flatMap((articleId) => headers.get(articleId) ?? []);
  return {
    id,
    slug,
    name,
    description,
    version,
    articles: articles.map((article) => ({
      id: article.id,
      title: article.title,
      status: article.status,
      inTrash: article.deletedAt !== null,
    })),
  };
}

/**
 * Chuỗi bài có thứ tự. Mọi thay đổi đều đi qua `ContentChangeService` và báo trang công khai, nên hai lần sửa
 * cùng lúc phải lần lượt. Nhờ vậy một bài không thể lọt vào hai chuỗi.
 */
export class SeriesService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async list(): Promise<AdminSeries[]> {
    const all = await this.#dependencies.series.list();
    const headers = await this.#liveArticles(all.flatMap(({ articleIds }) => articleIds));
    return all.map((series) => toView(series, headers));
  }

  async create(name: string): Promise<AdminSeries> {
    const { series, contentChange, clock } = this.#dependencies;
    const now = clock();
    const id = createId(now);
    await this.#rejectDuplicateName(
      contentChange.run(async (transaction) => {
        const taken = (await series.list(transaction)).map(({ slug }) => slug);
        const slug = uniqueSlug(name, { taken, fallback: 'series' });
        const draft = { id, name, slug, description: '', articleIds: [], version: 1 };
        // Chuỗi chưa có bài thì người đọc chưa thấy, nên không phải tạo lại trang công khai.
        await series.insert({ ...draft, createdAt: now, updatedAt: now }, transaction);
      }),
    );
    return this.#get(id);
  }

  async update(id: string, { version, ...input }: UpdateSeriesInput): Promise<AdminSeries> {
    const { series, contentChange, clock } = this.#dependencies;
    await this.#rejectDuplicateName(
      contentChange.run(async (transaction, markPublic) => {
        const all = await series.list(transaction);
        const current = requireSeries(all, id);
        if (current.version !== version)
          throw new AppError('VERSION_CONFLICT', { currentVersion: current.version });
        const { name = current.name, description = current.description } = input;
        const { articleIds = current.articleIds } = input;
        const next = { ...current, name, description, articleIds };
        if (isDeepStrictEqual(next, current)) return;
        await this.#assertArticles(next, all, transaction);
        await series.save({ ...next, version: version + 1, updatedAt: clock() }, transaction);
        markPublic();
      }),
    );
    return this.#get(id);
  }

  /** Bài vẫn còn, chỉ không còn thuộc chuỗi nào. */
  async remove(id: string): Promise<void> {
    const { series, contentChange, audit } = this.#dependencies;
    await contentChange.run(async (transaction, markPublic) => {
      const { name } = requireSeries(await series.list(transaction), id);
      await series.delete(id, transaction);
      const target = { id, title: name };
      await audit.record(
        { action: 'series_delete', actor: 'owner', result: 'success', target },
        transaction,
      );
      markPublic();
    });
  }

  /** Bài mới thêm phải còn dùng được và chưa thuộc chuỗi khác. Bài đã ở sẵn trong chuỗi thì được ở trong thùng rác. */
  async #assertArticles(next: Series, all: Series[], transaction: Transaction): Promise<void> {
    const present = all.find(({ id }) => id === next.id)?.articleIds ?? [];
    const added = next.articleIds.filter((id) => !present.includes(id));
    if (added.length === 0) return;
    const elsewhere = new Set(all.flatMap(({ articleIds }) => articleIds));
    const live = await this.#liveArticles(added, transaction);
    const isUsable = (id: string) => !elsewhere.has(id) && live.get(id)?.deletedAt === null;
    if (!added.every(isUsable))
      throw new AppError('VALIDATION_FAILED', [{ field: 'articleIds', issue: 'INVALID_VALUE' }]);
  }

  async #liveArticles(
    ids: string[],
    transaction?: Transaction,
  ): Promise<Map<string, ArticleHeader>> {
    const { articles, clock } = this.#dependencies;
    const headers = await articles.findHeaders(ids, transaction);
    const live = headers.filter((header) => !isExpired(header, clock()));
    return new Map(live.map((header) => [header.id, header]));
  }

  async #get(id: string): Promise<AdminSeries> {
    const found = (await this.list()).find((candidate) => candidate.id === id);
    if (!found) throw new AppError('NOT_FOUND');
    return found;
  }

  async #rejectDuplicateName(work: Promise<void>): Promise<void> {
    try {
      await work;
    } catch (error) {
      if (error instanceof DuplicateKeyError) throw new AppError('SERIES_NAME_TAKEN');
      throw error;
    }
  }
}
