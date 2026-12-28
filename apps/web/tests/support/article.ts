import type { AdminArticle } from '@personal-hub/shared';

export const ARTICLE_ID = '0123456789abcdef01234567';
const NOW = '2026-12-27T02:00:00.000Z';

export const articleOf = (change: Partial<AdminArticle> = {}): AdminArticle => ({
  id: ARTICLE_ID,
  type: 'post',
  status: 'draft',
  slug: 'bai',
  title: 'Post',
  excerpt: 'Mô tả',
  content: 'Content',
  cover: null,
  topics: [],
  references: [],
  pinned: false,
  isReady: false,
  publishedAt: null,
  updatedAt: NOW,
  contentUpdatedAt: NOW,
  createdAt: NOW,
  slugLocked: false,
  version: 1,
  ...change,
});
