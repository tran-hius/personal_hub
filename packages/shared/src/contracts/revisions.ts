import { z } from 'zod';
import { adminArticleSchema } from './articles.ts';
import { idSchema, timestampSchema } from './primitives.ts';

/** Một bản cũ trong lịch sử. `savedAt` là lúc bản đó từng được lưu. */
export const revisionItemSchema = z.strictObject({
  id: idSchema,
  title: adminArticleSchema.shape.title,
  savedAt: timestampSchema,
});

export const revisionSchema = z.strictObject({
  ...revisionItemSchema.shape,
  ...adminArticleSchema.pick({ excerpt: true, content: true, references: true }).shape,
});

export type RevisionItem = z.infer<typeof revisionItemSchema>;
export type Revision = z.infer<typeof revisionSchema>;
