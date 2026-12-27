import type { ArticleRevision } from '../../src/entities/article-revision.ts';
import type { RevisionRepository } from '../../src/interfaces/revision-repository.ts';
import type { DayRange, ViewCount, ViewRepository } from '../../src/interfaces/view-repository.ts';
import type { Restorable } from './in-memory-repositories.ts';

export class InMemoryRevisionRepository implements RevisionRepository, Restorable {
  /** Mới cất trước. */
  #revisions: ArticleRevision[] = [];

  snapshot = () => {
    const revisions = this.#revisions;
    return () => {
      this.#revisions = revisions;
    };
  };

  insert = (revision: ArticleRevision) => {
    this.#revisions = [revision, ...this.#revisions];
    return Promise.resolve();
  };

  list = (articleId: string) =>
    Promise.resolve(this.#of(articleId).map(({ id, title, savedAt }) => ({ id, title, savedAt })));

  find = (articleId: string, id: string) =>
    Promise.resolve(this.#of(articleId).find((revision) => revision.id === id) ?? null);

  listDates = (articleId: string) =>
    Promise.resolve(this.#of(articleId).map(({ id, createdAt }) => ({ id, createdAt })));

  deleteMany = (ids: string[]) => {
    this.#revisions = this.#revisions.filter(({ id }) => !ids.includes(id));
    return Promise.resolve();
  };

  deleteAll = (articleId: string) => {
    const mediaIds = this.#of(articleId).flatMap((revision) => revision.mediaIds);
    this.#revisions = this.#revisions.filter((revision) => revision.articleId !== articleId);
    return Promise.resolve([...new Set(mediaIds)]);
  };

  findUsedMedia = (mediaIds: string[]) => {
    const used = new Set(this.#revisions.flatMap((revision) => revision.mediaIds));
    return Promise.resolve(new Set(mediaIds.filter((id) => used.has(id))));
  };

  #of(articleId: string): ArticleRevision[] {
    return this.#revisions.filter((revision) => revision.articleId === articleId);
  }
}

type View = { articleId: string; day: Date; referrer: string | null };

/** Giữ từng lượt một rồi cộng khi được hỏi, thay vì cộng dồn như bản thật. */
export class InMemoryViewRepository implements ViewRepository, Restorable {
  #views: View[] = [];

  snapshot = () => {
    const views = this.#views;
    return () => {
      this.#views = views;
    };
  };

  record = (view: View) => {
    this.#views = [...this.#views, view];
    return Promise.resolve();
  };

  countReferrers = (day: Date) => {
    const today = this.#views.filter((view) => view.day.getTime() === day.getTime());
    return Promise.resolve(new Set(today.flatMap(({ referrer }) => referrer ?? [])).size);
  };

  hasReferrer = (day: Date, host: string) =>
    Promise.resolve(
      this.#views.some((view) => view.referrer === host && view.day.getTime() === day.getTime()),
    );

  countByDay = (range: DayRange) => {
    const rows = this.#sum(range, ({ day }) => day.toISOString());
    const dated = rows.map(({ key, views }) => ({ key: new Date(key), views }));
    return Promise.resolve(dated.sort((a, b) => a.key.getTime() - b.key.getTime()));
  };

  topArticles = (range: DayRange, limit: number) =>
    Promise.resolve(this.#sum(range, ({ articleId }) => articleId).slice(0, limit));

  topReferrers = (range: DayRange, limit: number) =>
    Promise.resolve(this.#sum(range, ({ referrer }) => referrer).slice(0, limit));

  deleteArticle = (articleId: string) => {
    this.#views = this.#views.filter((view) => view.articleId !== articleId);
    return Promise.resolve();
  };

  #sum({ from, until }: DayRange, keyOf: (view: View) => string | null): ViewCount<string>[] {
    const totals = new Map<string, number>();
    for (const view of this.#views) {
      const key = keyOf(view);
      if (key === null || view.day < from || view.day >= until) continue;
      totals.set(key, (totals.get(key) ?? 0) + 1);
    }
    return [...totals]
      .map(([key, views]) => ({ key, views }))
      .sort((a, b) => b.views - a.views || (a.key < b.key ? -1 : 1));
  }
}
