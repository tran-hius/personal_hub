import { z } from 'zod';
import { articleListItemSchema } from './articles.ts';
import { countSchema } from './primitives.ts';

export const STATS_DAYS = [7, 30, 90] as const;

const HOST_NAME = /^(?=.{1,253}$)[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;

/** Trang vừa đưa người đọc tới, chỉ gồm tên miền. `null` khi mở thẳng hoặc không rõ. */
export const recordViewSchema = z.strictObject({
  referrer: z.string().regex(HOST_NAME).nullable(),
});

export const statsQuerySchema = z.strictObject({
  days: z.enum(['7', '30', '90']).default('7').transform(Number),
});

const dayViewsSchema = z.strictObject({ day: z.iso.date(), views: countSchema });

export const statsSchema = z.strictObject({
  /** Mỗi ngày một dòng, cũ trước, kể cả ngày không có lượt xem. Ngày tính theo giờ Việt Nam. */
  daily: z.array(dayViewsSchema),
  total: countSchema,
  /** Tổng của khoảng ngay trước đó, cùng số ngày, để so sánh. */
  previousTotal: countSchema,
  topArticles: z.array(
    z.strictObject({
      ...articleListItemSchema.pick({ id: true, title: true }).shape,
      views: countSchema,
    }),
  ),
  referrers: z.array(z.strictObject({ host: z.string(), views: countSchema })),
});

export type RecordViewInput = z.infer<typeof recordViewSchema>;
export type StatsQuery = z.infer<typeof statsQuerySchema>;
export type Stats = z.infer<typeof statsSchema>;
