import { aiServiceSchema, idSchema, slugSchema } from '@personal-hub/shared';
import { z } from 'zod';

export const idParams = z.strictObject({ id: idSchema });
export const revisionParams = z.strictObject({ id: idSchema, revisionId: idSchema });
export const sessionParams = z.strictObject({ id: z.uuid() });
export const serviceParams = z.strictObject({ service: aiServiceSchema });
export const slugParams = z.strictObject({ slug: slugSchema });
