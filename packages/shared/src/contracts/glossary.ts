import { z } from 'zod';
import { idSchema } from './primitives.ts';

export const MAX_TERMS = 200;
export const MAX_TERM_LENGTH = 60;
export const MAX_ALIASES = 8;
export const MAX_DEFINITION_LENGTH = 300;

/** Khoảng trắng thừa chỉ làm chữ không khớp được với bài viết. */
const oneLine = (max: number) =>
  z
    .string()
    .transform((text) => text.normalize('NFC').replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(1).max(max));
const spellingSchema = oneLine(MAX_TERM_LENGTH).pipe(z.string().regex(/[\p{L}\p{N}]/u));

/** Một chữ khó và lời giải thích ngắn. `aliases` là các cách viết khác của cùng chữ đó. */
export const termInputSchema = z.strictObject({
  term: spellingSchema,
  aliases: z.array(spellingSchema).max(MAX_ALIASES),
  definition: oneLine(MAX_DEFINITION_LENGTH),
});
export const glossaryTermSchema = z.strictObject({ ...termInputSchema.shape, id: idSchema });

/** Hai cách viết giống nhau theo mắt người đọc: không phân biệt hoa thường, vẫn phân biệt dấu. */
export const spellingKey = (text: string): string => text.normalize('NFC').toLocaleLowerCase('vi');

export type TermInput = z.infer<typeof termInputSchema>;
export type GlossaryTerm = z.infer<typeof glossaryTermSchema>;
export type PublicTerm = TermInput;
