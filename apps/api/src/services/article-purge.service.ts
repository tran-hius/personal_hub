import type { Article, Trashed } from '../entities/article.ts';
import type { AuditEntry } from '../entities/audit-entry.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import type { RevisionRepository } from '../interfaces/revision-repository.ts';
import type { SeriesRepository } from '../interfaces/series-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import type { ViewRepository } from '../interfaces/view-repository.ts';
import type { AuditService } from './audit.service.ts';
import type { MediaLinkService } from './media-link.service.ts';

type Dependencies = {
  articles: ArticleRepository;
  revisions: RevisionRepository;
  views: ViewRepository;
  series: SeriesRepository;
  mediaLinks: MediaLinkService;
  audit: AuditService;
};

/** Xóa hẳn một bài, cùng lịch sử, lượt xem và chỗ của bài trong chuỗi. Xóa bằng tay và dọn tự động đều đi qua đây, để hai đường không khác nhau. */
export class ArticlePurgeService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async purge(
    article: Trashed<Article>,
    actor: AuditEntry['actor'],
    transaction: Transaction,
  ): Promise<void> {
    const { articles, revisions, views, series, mediaLinks, audit } = this.#dependencies;
    const { id, title, mediaIds } = article;
    await articles.delete(article, transaction);
    const oldMediaIds = await revisions.deleteAll(id, transaction);
    await views.deleteArticle(id, transaction);
    await series.removeArticle(id, transaction);
    await mediaLinks.release([...new Set([...mediaIds, ...oldMediaIds])], transaction);
    await audit.record(
      { action: 'article_purge', actor, result: 'success', target: { id, title } },
      transaction,
    );
  }
}
