import type { AdminArticle, Media, Reference, UpdateArticleInput } from '@personal-hub/shared';
import { pickChanges } from './field-changes.ts';

/** Những phần của bài mà trình soạn sửa được. */
export type ArticleFields = {
  type: AdminArticle['type'];
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover: Media | null;
  topicIds: string[];
  references: Reference[];
};
export type FieldName = keyof ArticleFields;

export const toFields = (article: AdminArticle): ArticleFields => ({
  type: article.type,
  title: article.title,
  slug: article.slug,
  excerpt: article.excerpt,
  content: article.content,
  cover: article.cover,
  topicIds: article.topics.map(({ id }) => id),
  references: article.references,
});

/** Chỉ gửi trường đã sửa. Slug không gửi thì máy chủ tự tạo theo tiêu đề. */
export function toUpdateInput(
  saved: ArticleFields,
  fields: ArticleFields,
): Omit<UpdateArticleInput, 'version'> {
  const { cover, ...sameName } = pickChanges(saved, fields);
  return { ...sameName, ...(cover !== undefined && { coverMediaId: cover?.id ?? null }) };
}
