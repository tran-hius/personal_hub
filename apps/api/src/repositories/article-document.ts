import { ObjectId } from 'mongodb';
import type { Article, ArticleHeader } from '../entities/article.ts';

type Ids = { coverMediaId: ObjectId | null; topicIds: ObjectId[]; mediaIds: ObjectId[] };
type TrashDates = { deletedAt?: Date; purgeAt?: Date };

/** Bài ở ngoài thùng rác thì không có `deletedAt` và `purgeAt`, kể cả `null`, theo mục 4 của DATABASE_DESIGN. */
export type ArticleDocument = Omit<
  Article,
  'id' | 'isAutosaved' | 'isReady' | keyof Ids | keyof TrashDates
> &
  Ids &
  // Bài tạo trước khi có hai trường này thì không có chúng.
  TrashDates & { _id: ObjectId; isAutosaved?: boolean; isReady?: boolean };
export type HeaderDocument = Omit<ArticleDocument, 'content' | 'references' | 'mediaIds'>;

export const HEADER_PROJECTION = { content: 0, references: 0, mediaIds: 0 };

export function toArticleDocument(article: Article): ArticleDocument {
  const { id, coverMediaId, topicIds, mediaIds, deletedAt, purgeAt, ...fields } = article;
  return {
    _id: new ObjectId(id),
    ...fields,
    coverMediaId: coverMediaId === null ? null : new ObjectId(coverMediaId),
    topicIds: topicIds.map((topicId) => new ObjectId(topicId)),
    mediaIds: mediaIds.map((mediaId) => new ObjectId(mediaId)),
    ...(deletedAt && purgeAt && { deletedAt, purgeAt }),
  };
}

export function toHeader<D extends HeaderDocument>({ _id, ...document }: D) {
  return {
    ...document,
    id: _id.toHexString(),
    isAutosaved: document.isAutosaved ?? false,
    isReady: document.isReady ?? false,
    coverMediaId: document.coverMediaId?.toHexString() ?? null,
    topicIds: document.topicIds.map((id) => id.toHexString()),
    deletedAt: document.deletedAt ?? null,
    purgeAt: document.purgeAt ?? null,
  } satisfies ArticleHeader;
}

export const toArticle = (document: ArticleDocument): Article => ({
  ...toHeader(document),
  mediaIds: document.mediaIds.map((id) => id.toHexString()),
});
