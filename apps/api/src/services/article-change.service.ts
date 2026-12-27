import { isPublic, type Article } from '../entities/article.ts';
import { isExpired } from '../entities/article-lifecycle.ts';
import type { AuditAction } from '../entities/audit-entry.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import { DuplicateKeyError } from '../interfaces/duplicate-key-error.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import type { AuditService } from './audit.service.ts';
import type { ContentChangeService } from './content-change.service.ts';

type Dependencies = {
  articles: ArticleRepository;
  contentChange: ContentChangeService;
  audit: AuditService;
  clock: Clock;
};
/** Bài và phiên bản mà chủ trang đang thấy. */
export type ArticleRef = { id: string; version: number };
type Change<T extends Article> = (article: Article, transaction: Transaction) => T | Promise<T>;

/** Đường duy nhất để thay đổi một bài: chống ghi đè, báo trang công khai và ghi nhật ký cùng một transaction. */
export class ArticleChangeService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  /** `change` trả về chính bài cũ thì không có gì được lưu hay ghi nhật ký. */
  async apply<T extends Article>(
    ref: ArticleRef,
    change: Change<T>,
    action?: AuditAction,
  ): Promise<T> {
    const { articles, contentChange, audit } = this.#dependencies;
    try {
      return await contentChange.run(async (transaction, markPublic) => {
        const current = await this.findCurrent(ref, transaction);
        const next = await change(current, transaction);
        if (next === current) return next;

        await articles.save(next, current.version, transaction);
        if (isPublic(current) || isPublic(next)) markPublic();
        const { id, title } = next;
        if (action)
          await audit.record(
            { action, actor: 'owner', result: 'success', target: { id, title } },
            transaction,
          );
        return next;
      });
    } catch (error) {
      if (error instanceof DuplicateKeyError) throw new AppError('SLUG_TAKEN');
      throw error;
    }
  }

  async findCurrent({ id, version }: ArticleRef, transaction?: Transaction): Promise<Article> {
    const { articles, clock } = this.#dependencies;
    const article = await articles.find(id, transaction);
    if (!article || isExpired(article, clock())) throw new AppError('NOT_FOUND');
    if (article.version !== version)
      throw new AppError('VERSION_CONFLICT', { currentVersion: article.version });
    return article;
  }
}
