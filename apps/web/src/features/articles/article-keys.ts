import type { ArticleFilter } from '../../services/articles-api.ts';

/** Khóa bộ nhớ đệm. Danh sách bài và thùng rác cùng cũ đi khi một bài đổi trạng thái. */
export const articleKeys = {
  lists: ['article-lists'] as const,
  all: ['article-lists', 'all'] as const,
  list: (filter: ArticleFilter) => ['article-lists', 'active', filter] as const,
  trash: (page: number) => ['article-lists', 'trash', page] as const,
};
export const topicKeys = { all: ['topics'] as const };
export const seriesKeys = { all: ['series'] as const };
export const siteBuildKey = ['site-build'] as const;
export const settingsKey = ['settings'] as const;
