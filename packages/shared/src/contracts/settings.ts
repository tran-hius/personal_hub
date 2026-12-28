import { z } from 'zod';
import { positiveIntSchema, timestampSchema } from './primitives.ts';

export const sortModeSchema = z.enum(['newest', 'oldest', 'recently_updated']);
const aboutContentSchema = z.string().max(200_000);
const sloganSchema = z.string().trim().max(120);
const introSchema = z.string().trim().max(500);
const nowLearningSchema = z.string().trim().max(500);

export const updateSettingsSchema = z
  .strictObject({
    version: positiveIntSchema,
    defaultSort: sortModeSchema.optional(),
    aboutContent: aboutContentSchema.optional(),
    slogan: sloganSchema.optional(),
    intro: introSchema.optional(),
    nowLearning: nowLearningSchema.optional(),
  })
  // `version` luôn có, nên phải có thêm ít nhất một trường nữa.
  .refine((input) => Object.keys(input).length > 1);

export const settingsSchema = z.strictObject({
  defaultSort: sortModeSchema,
  aboutContent: aboutContentSchema,
  /** Câu lớn nhất ở đầu trang chủ. */
  slogan: sloganSchema,
  /** Vài câu giới thiệu ngay dưới slogan. */
  intro: introSchema,
  /** Chủ trang đang học gì, hiện ở trang chủ. Trống thì ẩn. */
  nowLearning: nowLearningSchema,
  /** Lần gần nhất đổi riêng ô đó. `null` khi ô trống. */
  nowLearningAt: timestampSchema.nullable(),
  version: positiveIntSchema,
  updatedAt: timestampSchema,
});

export const siteInfoSchema = z.strictObject({
  ...settingsSchema.pick({
    defaultSort: true,
    aboutContent: true,
    slogan: true,
    intro: true,
  }).shape,
  // Lúc đưa bản mới lên, trang web có thể đọc API còn là bản cũ chưa có hai trường này.
  nowLearning: nowLearningSchema.default(''),
  nowLearningAt: timestampSchema.nullable().default(null),
  name: z.string().min(1),
});

export type SortMode = z.infer<typeof sortModeSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type SiteInfo = z.infer<typeof siteInfoSchema>;
