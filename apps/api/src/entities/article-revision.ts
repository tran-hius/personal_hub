import { isDeepStrictEqual } from 'node:util';
import type { Article } from './article.ts';

type Kept = Pick<Article, 'title' | 'excerpt' | 'content' | 'references'>;

/** Một bản cũ của bài. `savedAt` là lúc bản này từng được lưu, `createdAt` là lúc nó được cất vào lịch sử. */
export type ArticleRevision = Kept &
  Pick<Article, 'mediaIds'> & { id: string; articleId: string; savedAt: Date; createdAt: Date };
export type RevisionHeader = Pick<ArticleRevision, 'id' | 'title' | 'savedAt'>;

const pick = ({ title, excerpt, content, references }: Article): Kept => ({
  title,
  excerpt,
  content,
  references,
});

export function createRevision(id: string, article: Article, now: Date): ArticleRevision {
  const { id: articleId, mediaIds, updatedAt } = article;
  return { ...pick(article), id, articleId, mediaIds, savedAt: updatedAt, createdAt: now };
}

/** Có gì đáng giữ hay không: bài đang trống, hoặc lần sửa chỉ đổi chủ đề hay ảnh bìa thì không cần. */
export const isWorthKeeping = (current: Article, next: Article): boolean =>
  (current.title !== '' || current.content !== '') && !isDeepStrictEqual(pick(current), pick(next));

export type RevisionDate = Pick<ArticleRevision, 'id' | 'createdAt'>;
/** Các bản gần nhất luôn được giữ đủ, để quay lại được vài lần lưu vừa rồi. */
const ALWAYS_KEPT = 10;

/**
 * Khi có quá `limit` bản thì bỏ bản nào để lại khoảng trống nhỏ nhất giữa hai bản hai bên nó. Nhờ vậy lịch sử cũ
 * thưa dần nhưng vẫn trải đều. Bản đầu tiên không bao giờ bị bỏ. `revisions` xếp mới trước.
 */
export function chooseSurplus(revisions: RevisionDate[], limit: number): string[] {
  const kept = [...revisions];
  const surplus: string[] = [];
  while (kept.length > limit) {
    let [closest, smallestGap] = [ALWAYS_KEPT, Infinity];
    for (let index = ALWAYS_KEPT; index < kept.length - 1; index++) {
      const [newer, older] = [kept[index - 1], kept[index + 1]];
      const gap = (newer?.createdAt.getTime() ?? 0) - (older?.createdAt.getTime() ?? 0);
      if (gap < smallestGap) [closest, smallestGap] = [index, gap];
    }
    surplus.push(...kept.splice(closest, 1).map(({ id }) => id));
  }
  return surplus;
}
