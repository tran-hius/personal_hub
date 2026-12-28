import type { AdminArticle, CreateArticleInput } from '@personal-hub/shared';
import { createArticle, type Article } from '../entities/article.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import { DuplicateKeyError } from '../interfaces/duplicate-key-error.ts';
import type { Transaction, TransactionRunner } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';
import type { ArticleFieldsService } from './article-fields.service.ts';
import type { ArticleViewService } from './article-view.service.ts';

type Dependencies = {
  articles: ArticleRepository;
  fields: ArticleFieldsService;
  transactions: TransactionRunner;
  view: ArticleViewService;
  clock: Clock;
};
type NewArticle = CreateArticleInput & { title?: string };

/** Tạo bài nháp: trống, từ một mẫu, hoặc từ một ý tưởng. */
export class ArticleCreationService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async create(input: NewArticle): Promise<AdminArticle> {
    const { transactions } = this.#dependencies;
    return this.show(await transactions.run((transaction) => this.insert(input, transaction)));
  }

  /** Tạo bài trong transaction đang có, để việc khác cùng thành công hoặc cùng bị hủy. */
  async insert({ type, ...written }: NewArticle, transaction: Transaction): Promise<Article> {
    const { articles, fields, clock } = this.#dependencies;
    const now = clock();
    const blank = createArticle(createId(now), type, now);
    const derived = await fields.derive(blank, written, transaction);
    // Mẫu trống có sẵn tên thì cũng coi như chưa đặt, vì ghi chú chưa viết gì chưa có tên.
    const isEmpty = (written.content ?? '') === '' && written.title === undefined;
    const article = isEmpty ? blank : { ...blank, ...written, ...derived };
    await articles.insert(article, transaction).catch((error: unknown) => {
      throw error instanceof DuplicateKeyError ? new AppError('SLUG_TAKEN') : error;
    });
    return article;
  }

  show(article: Article): Promise<AdminArticle> {
    return this.#dependencies.view.detail(article);
  }
}
