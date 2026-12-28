import { z } from 'zod';
import { articleListItemSchema, versionSchema } from './articles.ts';
import { passwordInputSchema } from './account.ts';
import { pageMetaFields, pagingFields, timestampSchema } from './primitives.ts';

export const listTrashQuerySchema = z.strictObject(pagingFields);

export const purgeArticleSchema = z.strictObject({
  ...versionSchema.shape,
  password: passwordInputSchema,
});

export const trashItemSchema = z.strictObject({
  ...articleListItemSchema.pick({ id: true, type: true, title: true, version: true }).shape,
  deletedAt: timestampSchema,
  purgeAt: timestampSchema,
});

/** Có giờ máy chủ để web tính thời gian còn lại mà không phụ thuộc đồng hồ của máy người dùng. */
export const trashListSchema = z.strictObject({
  data: z.array(trashItemSchema),
  meta: z.strictObject({ ...pageMetaFields, serverTime: timestampSchema }),
});

export type ListTrashQuery = z.infer<typeof listTrashQuerySchema>;
export type PurgeArticleInput = z.infer<typeof purgeArticleSchema>;
export type TrashItem = z.infer<typeof trashItemSchema>;
