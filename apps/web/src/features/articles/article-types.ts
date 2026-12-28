import type { ArticleType } from '@personal-hub/shared';

export const ARTICLE_TYPE_LABELS: Record<ArticleType, string> = {
  post: 'Post',
  note: 'Note',
  project: 'Project',
};

export const ARTICLE_TYPE_OPTIONS = (Object.keys(ARTICLE_TYPE_LABELS) as ArticleType[]).map(
  (value) => ({ value, label: ARTICLE_TYPE_LABELS[value] }),
);
