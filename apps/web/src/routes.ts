import { index, layout, route, type RouteConfig } from '@react-router/dev/routes';
import { buildSnapshot } from './services/snapshot.server.ts';

const snapshot = buildSnapshot();
/** React Router không cho tạo trang nếu một loại trang chưa có trang nào, ví dụ khi chưa đăng bài đầu tiên. */
const whenAny = (items: unknown[] | undefined, page: ReturnType<typeof route>) =>
  items?.length === 0 ? [] : [page];

export default [
  layout('pages/public/layout.tsx', [
    index('pages/public/home.tsx'),
    route('posts', 'pages/public/posts.tsx'),
    route('notes', 'pages/public/notes.tsx'),
    route('projects', 'pages/public/projects.tsx'),
    route('topics', 'pages/public/topics.tsx'),
    route('series', 'pages/public/series-list.tsx'),
    route('about', 'pages/public/about.tsx'),
    route('search', 'pages/public/search.tsx'),
    route('404', 'pages/public/not-found.tsx'),
    ...whenAny(snapshot?.articles, route('posts/:slug', 'pages/public/article.tsx')),
    ...whenAny(snapshot?.topics, route('topics/:slug', 'pages/public/topic.tsx')),
    ...whenAny(snapshot?.series, route('series/:slug', 'pages/public/series.tsx')),
  ]),
  route('search-index.json', 'pages/files/search-index.ts'),
  route('build-info.json', 'pages/files/build-info.ts'),
  route('rss.xml', 'pages/files/feed.ts'),
  route('sitemap.xml', 'pages/files/sitemap.ts'),
  route('robots.txt', 'pages/files/robots.ts'),
  route('admin', 'pages/admin/layout.tsx', [
    index('pages/admin/overview.tsx'),
    route('articles', 'pages/admin/articles.tsx'),
    route('articles/:id', 'pages/admin/article-editor.tsx'),
    route('board', 'pages/admin/board.tsx'),
    route('ideas', 'pages/admin/ideas.tsx'),
    route('topics', 'pages/admin/topics.tsx'),
    route('series', 'pages/admin/series.tsx'),
    route('glossary', 'pages/admin/glossary.tsx'),
    route('media', 'pages/admin/media.tsx'),
    route('activity', 'pages/admin/activity.tsx'),
    route('security', 'pages/admin/security.tsx'),
    route('trash', 'pages/admin/trash.tsx'),
    route('writer', 'pages/admin/writer.tsx'),
    route('settings', 'pages/admin/settings.tsx'),
  ]),
] satisfies RouteConfig;
