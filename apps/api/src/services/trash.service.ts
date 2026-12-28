import type {
  AdminArticle,
  ListTrashQuery,
  PurgeArticleInput,
  TrashItem,
} from '@personal-hub/shared';
import { requireTrashed, restoreArticle, trashArticle } from '../entities/article-lifecycle.ts';
import type { ArticleQueries } from '../interfaces/article-queries.ts';
import type { PageOf } from '../interfaces/paging.ts';
import type { TransactionRunner } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import type { ArticleChangeService, ArticleRef } from './article-change.service.ts';
import type { ArticlePurgeService } from './article-purge.service.ts';
import { toTrashItem, type ArticleViewService } from './article-view.service.ts';
import type { AuditService } from './audit.service.ts';
import type { PasswordCheckService } from './password-check.service.ts';
import type { PasswordGuard } from './password-guard.service.ts';

/** Đếm theo tài khoản và tách khỏi đăng nhập, nên bị chặn xóa vẫn đăng nhập và viết bài được. */
const ATTEMPT_KEY = 'purge:owner';

type Dependencies = {
  queries: ArticleQueries;
  changes: ArticleChangeService;
  purger: ArticlePurgeService;
  passwordCheck: PasswordCheckService;
  passwordGuard: PasswordGuard;
  transactions: TransactionRunner;
  audit: AuditService;
  view: ArticleViewService;
  clock: Clock;
};
export type TrashPage = PageOf<TrashItem> & { serverTime: string };

/** Thùng rác: bài nằm đây 48 giờ, khôi phục được, hoặc xóa hẳn sớm bằng mật khẩu. */
export class TrashService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async list(page: ListTrashQuery): Promise<TrashPage> {
    const { queries, clock } = this.#dependencies;
    const now = clock();
    const { items, total } = await queries.listTrash(now, page);
    return { items: items.map(toTrashItem), total, serverTime: now.toISOString() };
  }

  async moveToTrash(ref: ArticleRef): Promise<TrashItem> {
    const { changes, clock } = this.#dependencies;
    return toTrashItem(
      await changes.apply(ref, (current) => trashArticle(current, clock()), 'article_trash'),
    );
  }

  async restore(ref: ArticleRef): Promise<AdminArticle> {
    const { changes, view, clock } = this.#dependencies;
    return view.detail(
      await changes.apply(ref, (current) => restoreArticle(current, clock()), 'article_restore'),
    );
  }

  async purge(id: string, { version, password }: PurgeArticleInput): Promise<void> {
    const { changes, purger, transactions } = this.#dependencies;
    const ref = { id, version };
    // Bài không xóa được thì báo ngay, không làm mất một lượt thử mật khẩu.
    const { title } = requireTrashed(await changes.findCurrent(ref));
    await this.#assertPassword(password, { id, title });
    // Đọc lại trong transaction: bài có thể vừa được khôi phục ở tab khác.
    await transactions.run(async (transaction) => {
      const article = requireTrashed(await changes.findCurrent(ref, transaction));
      await purger.purge(article, 'owner', transaction);
    });
  }

  async #assertPassword(password: string, target: { id: string; title: string }): Promise<void> {
    const { passwordCheck, passwordGuard, audit } = this.#dependencies;
    const limit = passwordGuard.forOwner(ATTEMPT_KEY);
    const result = await passwordCheck.check({ limit, password });
    if (result.admin) return;
    await audit.record({ action: 'article_purge', actor: 'owner', result: 'failure', target });
    throw new AppError('PASSWORD_INCORRECT', { attemptsLeft: result.attemptsLeft });
  }
}
