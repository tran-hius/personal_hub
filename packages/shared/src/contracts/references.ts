import { z } from 'zod';
import { httpUrlSchema, slugOf } from './primitives.ts';

export const referenceTypeSchema = z.enum([
  'web',
  'documentation',
  'paper',
  'pdf',
  'publication',
  'manual',
]);

/** Chỉ năm, năm và tháng, hoặc đủ ngày, vì nhiều nguồn không ghi ngày cụ thể. */
const partialDateSchema = z.union([
  z.string().regex(/^\d{4}$/),
  z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/),
  z.iso.date(),
]);

export const referenceSchema = z.strictObject({
  key: slugOf(40),
  type: referenceTypeSchema,
  title: z.string().trim().min(1).max(500),
  authors: z.string().max(500).nullable(),
  url: httpUrlSchema.nullable(),
  publisher: z.string().max(200).nullable(),
  publishedDate: partialDateSchema.nullable(),
  accessedDate: z.iso.date().nullable(),
  note: z.string().max(1000).nullable(),
});

export type Reference = z.infer<typeof referenceSchema>;
