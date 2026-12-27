import { z } from 'zod';
import { countSchema, idSchema, slugSchema, uniqueIdsSchema } from './primitives.ts';

const topicNameSchema = z.string().trim().min(1).max(60);

export const topicInputSchema = z.strictObject({ name: topicNameSchema });
export const reorderTopicsSchema = z.strictObject({ topicIds: uniqueIdsSchema });

/** `articleCount` chỉ đếm bài đã đăng. */
export const publicTopicSchema = z.strictObject({
  slug: slugSchema,
  name: topicNameSchema,
  articleCount: countSchema,
});

/** `articleCount` đếm mọi bài, kể cả nháp và trong thùng rác. */
export const adminTopicSchema = z.strictObject({
  ...publicTopicSchema.shape,
  id: idSchema,
  position: countSchema,
});

export type TopicInput = z.infer<typeof topicInputSchema>;
export type ReorderTopicsInput = z.infer<typeof reorderTopicsSchema>;
export type PublicTopic = z.infer<typeof publicTopicSchema>;
export type AdminTopic = z.infer<typeof adminTopicSchema>;
