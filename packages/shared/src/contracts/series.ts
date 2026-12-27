import { z } from 'zod';
import { articleListItemSchema } from './articles.ts';
import { idSchema, positiveIntSchema, slugSchema, uniqueIdsSchema } from './primitives.ts';

const seriesNameSchema = z.string().trim().min(1).max(100);
const seriesDescriptionSchema = z.string().trim().max(300);

export const createSeriesSchema = z.strictObject({ name: seriesNameSchema });

/** `articleIds` là toàn bộ bài của chuỗi, theo đúng thứ tự đọc. */
export const updateSeriesSchema = z.strictObject({
  version: positiveIntSchema,
  name: seriesNameSchema.optional(),
  description: seriesDescriptionSchema.optional(),
  articleIds: uniqueIdsSchema.max(100).optional(),
});

/** Chuỗi trên trang công khai. `articles` là đường dẫn của các bài đã đăng, theo thứ tự đọc. */
export const publicSeriesSchema = z.strictObject({
  slug: slugSchema,
  name: seriesNameSchema,
  description: seriesDescriptionSchema,
  articles: z.array(slugSchema).min(1),
});

/** `articles` gồm cả bài nháp và bài trong thùng rác, vì khôi phục bài thì bài về lại đúng chỗ. */
export const adminSeriesSchema = z.strictObject({
  ...publicSeriesSchema.pick({ slug: true, name: true, description: true }).shape,
  id: idSchema,
  articles: z.array(
    z.strictObject({
      ...articleListItemSchema.pick({ id: true, title: true, status: true }).shape,
      inTrash: z.boolean(),
    }),
  ),
  version: positiveIntSchema,
});

export type CreateSeriesInput = z.infer<typeof createSeriesSchema>;
export type UpdateSeriesInput = z.infer<typeof updateSeriesSchema>;
export type PublicSeries = z.infer<typeof publicSeriesSchema>;
export type AdminSeries = z.infer<typeof adminSeriesSchema>;
