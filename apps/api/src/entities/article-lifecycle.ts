import { AppError } from '../utils/app-error.ts';
import { assertNotInTrash, withChange, type Article, type Trashed } from './article.ts';

const TRASH_MS = 48 * 60 * 60_000;

/** Đủ 48 giờ thì coi như đã xóa, kể cả khi việc dọn chưa chạy tới. */
export const isExpired = ({ purgeAt }: Pick<Article, 'purgeAt'>, now: Date) =>
  purgeAt !== null && purgeAt <= now;

function assertInTrash(article: Article): asserts article is Trashed<Article> {
  if (!article.deletedAt || !article.purgeAt) throw new AppError('ARTICLE_NOT_IN_TRASH');
}

/** Lấy bài trong thùng rác để xóa hẳn. Bài ở ngoài thùng rác thì bị từ chối. */
export function requireTrashed(article: Article): Trashed<Article> {
  assertInTrash(article);
  return article;
}

export function publishArticle(article: Article, now: Date): Article {
  assertNotInTrash(article);
  if (article.status === 'published') return article;
  return withChange(
    article,
    { status: 'published', isReady: false, publishedAt: article.publishedAt ?? now } as const,
    now,
  );
}

/** Nháp không ghim được, nên gỡ bài thì bỏ ghim luôn. */
export function unpublishArticle(article: Article, now: Date): Article {
  assertNotInTrash(article);
  if (article.status === 'draft') return article;
  return withChange(article, { status: 'draft', pinnedAt: null } as const, now);
}

/** Chỉ là dấu để theo dõi. Bài đang đăng thì không còn gì để chờ. */
export function markReady(article: Article, isReady: boolean, now: Date): Article {
  assertNotInTrash(article);
  if (article.status === 'published') throw new AppError('ARTICLE_ALREADY_PUBLISHED');
  return article.isReady === isReady ? article : withChange(article, { isReady }, now);
}

export function pinArticle(article: Article, now: Date): Article {
  assertNotInTrash(article);
  if (article.status !== 'published') throw new AppError('ARTICLE_NOT_PUBLISHED');
  return article.pinnedAt ? article : withChange(article, { pinnedAt: now }, now);
}

export function unpinArticle(article: Article, now: Date): Article {
  assertNotInTrash(article);
  return article.pinnedAt ? withChange(article, { pinnedAt: null }, now) : article;
}

export function trashArticle(article: Article, now: Date): Trashed<Article> {
  assertNotInTrash(article);
  const purgeAt = new Date(now.getTime() + TRASH_MS);
  return withChange(article, { deletedAt: now, purgeAt, pinnedAt: null }, now);
}

export function restoreArticle(article: Article, now: Date): Article {
  assertInTrash(article);
  return withChange(article, { status: 'draft', deletedAt: null, purgeAt: null } as const, now);
}
