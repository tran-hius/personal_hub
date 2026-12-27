import { z } from 'zod';
import { countSchema } from './primitives.ts';

export const healthSchema = z.strictObject({
  status: z.enum(['ok', 'degraded']),
  database: z.enum(['up', 'down']),
});

export const cleanupResultSchema = z.strictObject({
  purgedArticles: countSchema,
  deletedMedia: countSchema,
  buildRequested: z.boolean(),
});

export type Health = z.infer<typeof healthSchema>;
export type CleanupResult = z.infer<typeof cleanupResultSchema>;
