import { z } from 'zod';
import { httpUrlSchema, idSchema, pagingFields, timestampSchema } from './primitives.ts';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const altSchema = z.string().max(300);

export const imageSchema = z.strictObject({
  url: httpUrlSchema,
  alt: altSchema,
  width: z.int().min(1),
  height: z.int().min(1),
});

export const mediaSchema = z.strictObject({ ...imageSchema.shape, id: idSchema });

export const mediaSignatureSchema = z.strictObject({
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  bytes: z.int().min(1).max(MAX_IMAGE_BYTES),
  alt: altSchema,
});

export const uploadTicketSchema = z.strictObject({
  mediaId: idSchema,
  uploadUrl: httpUrlSchema,
  fields: z.record(z.string(), z.string()),
  expiresAt: timestampSchema,
});

export const listMediaQuerySchema = z.strictObject(pagingFields);

/** Ảnh trong kho, kèm những nơi đang dùng. */
export const mediaItemSchema = z.strictObject({
  ...mediaSchema.shape,
  createdAt: timestampSchema,
  usedBy: z.array(z.strictObject({ id: idSchema, title: z.string(), isInTrash: z.boolean() })),
  isInAbout: z.boolean(),
  /** Lúc ảnh có thể bị dọn, vì không nơi nào dùng. `null` khi ảnh còn được giữ. */
  cleanupAt: timestampSchema.nullable(),
});

export type ListMediaQuery = z.infer<typeof listMediaQuerySchema>;
export type MediaItem = z.infer<typeof mediaItemSchema>;
export type Image = z.infer<typeof imageSchema>;
export type Media = z.infer<typeof mediaSchema>;
export type MediaSignatureInput = z.infer<typeof mediaSignatureSchema>;
export type UploadTicket = z.infer<typeof uploadTicketSchema>;
