import type { AdminArticle } from '@personal-hub/shared';
import {
  markReady,
  pinArticle,
  publishArticle,
  unpinArticle,
  unpublishArticle,
} from '../entities/article-lifecycle.ts';
import type { Clock } from '../types/clock.ts';
import type { ArticleChangeService, ArticleRef } from './article-change.service.ts';
import type { ArticleViewService } from './article-view.service.ts';
import type { PublishCheckService } from './publish-check.service.ts';

type Dependencies = {
  changes: ArticleChangeService;
  publishCheck: PublishCheckService;
  view: ArticleViewService;
  clock: Clock;
};

/** Quyết định bài nào người đọc thấy, và bài nào đứng đầu. */
export class PublishingService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async publish(ref: ArticleRef): Promise<AdminArticle> {
    const { changes, publishCheck, view, clock } = this.#dependencies;
    const article = await changes.apply(
      ref,
      (current) => {
        const next = publishArticle(current, clock());
        publishCheck.assertPublishable(next);
        return next;
      },
      'article_publish',
    );
    return view.detail(article);
  }

  async unpublish(ref: ArticleRef): Promise<AdminArticle> {
    const { changes, view, clock } = this.#dependencies;
    const unpublish = (current: Parameters<typeof unpublishArticle>[0]) =>
      unpublishArticle(current, clock());
    return view.detail(await changes.apply(ref, unpublish, 'article_unpublish'));
  }

  async markReady(ref: ArticleRef, isReady: boolean): Promise<AdminArticle> {
    const { changes, view, clock } = this.#dependencies;
    return view.detail(await changes.apply(ref, (current) => markReady(current, isReady, clock())));
  }

  async pin(ref: ArticleRef): Promise<AdminArticle> {
    const { changes, view, clock } = this.#dependencies;
    return view.detail(await changes.apply(ref, (current) => pinArticle(current, clock())));
  }

  async unpin(ref: ArticleRef): Promise<AdminArticle> {
    const { changes, view, clock } = this.#dependencies;
    return view.detail(await changes.apply(ref, (current) => unpinArticle(current, clock())));
  }
}
