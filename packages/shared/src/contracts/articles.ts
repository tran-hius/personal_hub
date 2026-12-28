import { z } from 'zod';
import { imageSchema, mediaSchema } from './media.ts';
import {
  idSchema,
  pagingFields,
  slugSchema,
  timestampSchema,
  uniqueBy,
  uniqueIdsSchema,
  positiveIntSchema,
} from './primitives.ts';
import { referenceSchema } from './references.ts';
import { adminTopicSchema, publicTopicSchema } from './topics.ts';

export const articleTypeSchema = z.enum(['post', 'project', 'note']);
export const articleStatusSchema = z.enum(['draft', 'published']);

const titleSchema = z.string().max(200);
const excerptSchema = z.string().max(300);
const contentSchema = z.string().max(200_000);
const referencesSchema = uniqueBy(referenceSchema, ({ key }) => key).max(100);

// Request

/** `content` là nội dung có sẵn, ví dụ của một mẫu bài. */
export const createArticleSchema = z.strictObject({
  type: articleTypeSchema,
  content: contentSchema.optional(),
});

/** Body của mọi hành động trên một bài: đăng, gỡ, ghim, bỏ ghim, xóa, khôi phục. */
export const versionSchema = z.strictObject({ version: positiveIntSchema });

export const updateArticleSchema = z.strictObject({
  version: positiveIntSchema,
  type: articleTypeSchema.optional(),
  title: titleSchema.optional(),
  slug: slugSchema.optional(),
  excerpt: excerptSchema.optional(),
  content: contentSchema.optional(),
  coverMediaId: idSchema.nullable().optional(),
  topicIds: uniqueIdsSchema.max(10).optional(),
  references: referencesSchema.optional(),
  /** Trình soạn tự lưu, không phải chủ trang bấm. Chỉ để lịch sử không đầy những bản cách nhau vài giây. */
  isAutosave: z.boolean().optional(),
});

export const listArticlesQuerySchema = z.strictObject({
  ...pagingFields,
  type: articleTypeSchema.optional(),
  status: articleStatusSchema.optional(),
  topicId: idSchema.optional(),
});

export const listPublicArticlesQuerySchema = z.strictObject({
  ...pagingFields,
  type: articleTypeSchema.optional(),
  topic: slugSchema.optional(),
});

// Response công khai

export const articleSummarySchema = z.strictObject({
  slug: slugSchema,
  type: articleTypeSchema,
  title: titleSchema,
  excerpt: excerptSchema,
  cover: imageSchema.nullable(),
  topics: z.array(publicTopicSchema.pick({ slug: true, name: true })),
  pinned: z.boolean(),
  publishedAt: timestampSchema,
  contentUpdatedAt: timestampSchema,
  readingMinutes: positiveIntSchema,
});

export const publicArticleSchema = z.strictObject({
  ...articleSummarySchema.shape,
  content: contentSchema,
  references: referencesSchema,
});

// Response quản trị

export const articleListItemSchema = z.strictObject({
  id: idSchema,
  type: articleTypeSchema,
  status: articleStatusSchema,
  slug: slugSchema,
  title: titleSchema,
  topics: z.array(adminTopicSchema.pick({ id: true, name: true })),
  pinned: z.boolean(),
  /** Chủ trang đã đánh dấu là viết xong, chờ đăng. Chỉ để theo dõi, không tự đăng gì. */
  isReady: z.boolean(),
  publishedAt: timestampSchema.nullable(),
  updatedAt: timestampSchema,
  version: positiveIntSchema,
});

export const adminArticleSchema = z.strictObject({
  ...articleListItemSchema.shape,
  excerpt: excerptSchema,
  content: contentSchema,
  cover: mediaSchema.nullable(),
  references: referencesSchema,
  slugLocked: z.boolean(),
  contentUpdatedAt: timestampSchema,
  createdAt: timestampSchema,
});

export type ArticleType = z.infer<typeof articleTypeSchema>;
export type ArticleStatus = z.infer<typeof articleStatusSchema>;
export type CreateArticleInput = z.infer<typeof createArticleSchema>;
export type VersionInput = z.infer<typeof versionSchema>;
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;
export type ListArticlesQuery = z.infer<typeof listArticlesQuerySchema>;
export type ListPublicArticlesQuery = z.infer<typeof listPublicArticlesQuerySchema>;
export type ArticleSummary = z.infer<typeof articleSummarySchema>;
export type PublicArticle = z.infer<typeof publicArticleSchema>;
export type ArticleListItem = z.infer<typeof articleListItemSchema>;
export type AdminArticle = z.infer<typeof adminArticleSchema>;
