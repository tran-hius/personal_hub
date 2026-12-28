import { expect, test } from 'vitest';
import {
  adminArticleSchema,
  adminSeriesSchema,
  adminTopicSchema,
  articleListItemSchema,
  articleSummarySchema,
  cleanupResultSchema,
  dataOf,
  healthSchema,
  mediaSchema,
  pageOf,
  publicArticleSchema,
  publicTopicSchema,
  sessionSchema,
  settingsSchema,
  siteBuildSchema,
  siteInfoSchema,
  snapshotSchema,
  trashItemSchema,
  trashListSchema,
  uploadTicketSchema,
} from '../../src/index.ts';
import {
  ID,
  NOW,
  adminArticle,
  articleListItem,
  articleSummary,
  image,
  publicArticle,
  siteInfo,
} from './fixtures.ts';

const publicTopic = { slug: 'hoc-may', name: 'Học máy', articleCount: 2 };
const trashItem = { id: ID, type: 'post', title: 'A', deletedAt: NOW, purgeAt: NOW, version: 4 };
const snapshot = {
  contentVersion: 7,
  generatedAt: NOW,
  articleCount: 1,
  site: siteInfo,
  topics: [publicTopic],
  series: [{ slug: 'nhap-mon', name: 'Nhập môn', description: '', articles: [publicArticle.slug] }],
  articles: [publicArticle],
};

/** Hai trường này của `SiteInfo` có giá trị mặc định, vì trang web có thể đọc API còn là bản cũ. */
const isAddedLater = (field: string, schema: string) =>
  schema === 'SiteInfo' && field.startsWith('nowLearning');

test.each([
  ['ArticleSummary', articleSummarySchema, articleSummary],
  ['PublicArticle', publicArticleSchema, publicArticle],
  ['ArticleListItem', articleListItemSchema, articleListItem],
  ['AdminArticle', adminArticleSchema, adminArticle],
  ['TrashItem', trashItemSchema, trashItem],
  [
    'AdminSeries',
    adminSeriesSchema,
    {
      id: ID,
      slug: 'nhap-mon',
      name: 'Nhập môn',
      description: '',
      articles: [{ id: ID, title: 'A', status: 'draft', inTrash: false }],
      version: 1,
    },
  ],
  ['Media', mediaSchema, { ...image, id: ID }],
  [
    'UploadTicket',
    uploadTicketSchema,
    {
      mediaId: ID,
      uploadUrl: 'https://api.cloudinary.com/v1_1/demo/image/upload',
      fields: { signature: 'x' },
      expiresAt: NOW,
    },
  ],
  ['PublicTopic', publicTopicSchema, publicTopic],
  ['AdminTopic', adminTopicSchema, { ...publicTopic, id: ID, position: 0 }],
  ['Session', sessionSchema, { accessToken: 'x.y.z', expiresInSeconds: 900, username: 'hieu' }],
  [
    'Settings',
    settingsSchema,
    {
      defaultSort: 'newest',
      aboutContent: '',
      slogan: '',
      intro: '',
      nowLearning: '',
      nowLearningAt: null,
      version: 1,
      updatedAt: NOW,
    },
  ],
  ['SiteInfo', siteInfoSchema, siteInfo],
  ['Snapshot', snapshotSchema, snapshot],
  [
    'SiteBuild',
    siteBuildSchema,
    { state: 'updating', contentVersion: 7, publishedVersion: null, requestedAt: NOW, error: null },
  ],
  ['Health', healthSchema, { status: 'ok', database: 'up' }],
  [
    'CleanupResult',
    cleanupResultSchema,
    { purgedArticles: 0, deletedMedia: 0, buildRequested: false },
  ],
])('%s: nhận mẫu đúng, từ chối khi thiếu hoặc thừa trường', (name, schema, sample) => {
  expect(schema.safeParse(sample).success).toBe(true);
  expect(schema.safeParse({ ...sample, _id: ID }).success).toBe(false);
  for (const field of Object.keys(sample).filter((field) => !isAddedLater(field, name))) {
    const incomplete = Object.fromEntries(Object.entries(sample).filter(([key]) => key !== field));
    expect(schema.safeParse(incomplete).success, `thiếu ${field}`).toBe(false);
  }
});

test('bài công khai bắt buộc có ngày đăng', () => {
  expect(publicArticleSchema.safeParse({ ...publicArticle, publishedAt: null }).success).toBe(
    false,
  );
});

test('snapshot thiếu bài bị từ chối', () => {
  expect(snapshotSchema.safeParse({ ...snapshot, articleCount: 2 }).success).toBe(false);
  const series = [{ ...snapshot.series[0], articles: ['bai-khong-co'] }];
  expect(snapshotSchema.safeParse({ ...snapshot, series }).success).toBe(false);
});

test('vỏ bọc data và meta', () => {
  expect(dataOf(healthSchema).safeParse({ data: { status: 'ok', database: 'up' } }).success).toBe(
    true,
  );
  expect(dataOf(healthSchema).safeParse({ status: 'ok', database: 'up' }).success).toBe(false);

  const page = { data: [articleListItem], meta: { page: 1, pageSize: 20, total: 1 } };
  expect(pageOf(articleListItemSchema).safeParse(page).success).toBe(true);
  expect(pageOf(articleListItemSchema).safeParse({ data: page.data }).success).toBe(false);
});

test('danh sách thùng rác có thêm giờ máy chủ', () => {
  const meta = { page: 1, pageSize: 20, total: 1 };
  expect(
    trashListSchema.safeParse({ data: [trashItem], meta: { ...meta, serverTime: NOW } }).success,
  ).toBe(true);
  expect(trashListSchema.safeParse({ data: [trashItem], meta }).success).toBe(false);
});
