import type { Snapshot } from '@personal-hub/shared';

/** Đường dẫn của các trang công khai. Đổi ở đây thì link đã chia sẻ sẽ hỏng. */
export const sitePaths = {
  home: '/',
  posts: '/posts',
  notes: '/notes',
  projects: '/projects',
  topics: '/topics',
  series: '/series',
  about: '/about',
  search: '/search',
  feed: '/rss.xml',
  article: (slug: string) => `/posts/${slug}`,
  topic: (slug: string) => `/topics/${slug}`,
  oneSeries: (slug: string) => `/series/${slug}`,
};

const slugsOf = (items: { slug: string }[]) => items.map(({ slug }) => slug);

/** Mọi trang có nội dung, dùng để tạo sẵn HTML và làm sitemap. */
export const contentPaths = ({ articles, topics, series }: Snapshot): string[] => [
  sitePaths.home,
  sitePaths.posts,
  sitePaths.notes,
  sitePaths.projects,
  sitePaths.topics,
  sitePaths.series,
  sitePaths.about,
  ...slugsOf(articles).map(sitePaths.article),
  ...slugsOf(topics).map(sitePaths.topic),
  ...slugsOf(series).map(sitePaths.oneSeries),
];

/** Trang và file không có trong sitemap: tìm kiếm, trang lỗi, dữ liệu cho máy đọc. */
export const TOOL_PATHS = [
  sitePaths.search,
  '/404',
  sitePaths.feed,
  '/search-index.json',
  '/build-info.json',
  '/sitemap.xml',
  '/robots.txt',
];
