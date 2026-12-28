import { z } from 'zod';
import { publicArticleSchema } from './articles.ts';
import { termInputSchema } from './glossary.ts';
import { countSchema, timestampSchema } from './primitives.ts';
import { publicSeriesSchema } from './series.ts';
import { siteInfoSchema } from './settings.ts';
import { publicTopicSchema } from './topics.ts';

/** Toàn bộ nội dung công khai tại một thời điểm, dùng lúc tạo trang. */
export const snapshotSchema = z
  .strictObject({
    contentVersion: countSchema,
    generatedAt: timestampSchema,
    articleCount: countSchema,
    site: siteInfoSchema,
    topics: z.array(publicTopicSchema),
    series: z.array(publicSeriesSchema),
    articles: z.array(publicArticleSchema),
    /** API đời trước chưa có phần này. */
    glossary: z.array(termInputSchema).default([]),
  })
  .refine(({ articleCount, articles }) => articleCount === articles.length, {
    path: ['articleCount'],
  })
  .refine(
    ({ series, articles }) => {
      const slugs = new Set(articles.map(({ slug }) => slug));
      return series.flatMap((one) => one.articles).every((slug) => slugs.has(slug));
    },
    { path: ['series'] },
  );

export const siteBuildSchema = z.strictObject({
  state: z.enum(['up_to_date', 'updating', 'failed']),
  contentVersion: countSchema,
  publishedVersion: countSchema.nullable(),
  requestedAt: timestampSchema.nullable(),
  error: z.string().nullable(),
});

export type Snapshot = z.infer<typeof snapshotSchema>;
export type SiteBuild = z.infer<typeof siteBuildSchema>;
