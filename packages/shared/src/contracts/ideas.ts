import { z } from 'zod';
import { idSchema, timestampSchema } from './primitives.ts';

/** Đủ nhiều để không ai chạm tới khi dùng thật, và hộp không phình mãi. */
export const MAX_IDEAS = 500;
export const MAX_IDEA_LENGTH = 2000;
const ideaTextSchema = z.string().trim().min(1).max(MAX_IDEA_LENGTH);

export const createIdeaSchema = z.strictObject({ text: ideaTextSchema });

export const ideaSchema = z.strictObject({
  id: idSchema,
  text: ideaTextSchema,
  createdAt: timestampSchema,
});

export type CreateIdeaInput = z.infer<typeof createIdeaSchema>;
export type Idea = z.infer<typeof ideaSchema>;
