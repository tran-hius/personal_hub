import type { PublicArticle, Snapshot } from '@personal-hub/shared';
import { parseMarkdown, walk } from '@personal-hub/shared/markdown';
import { rememberByInput } from '../../services/remember.ts';
import { SITE_ORIGIN } from './page-meta.ts';
import { sitePaths } from './site-paths.ts';

const ARTICLE_PATH = new RegExp(`^${sitePaths.article('([^/]+)')}/?$`);

/** Đường dẫn của bài mà link đi tới, `null` nếu link đi nơi khác. Link có tên miền của trang cũng tính. */
function articleSlugOf(url: string): string | null {
  const target = URL.parse(url, SITE_ORIGIN);
  if (target?.origin !== SITE_ORIGIN) return null;
  return ARTICLE_PATH.exec(target.pathname)?.[1] ?? null;
}

/** Các bài mà `content` có link tới. Đọc bằng bộ phân tích Markdown nên link trong code không tính. */
function linkedSlugs(content: string): Set<string> {
  try {
    const urls = [...walk(parseMarkdown(content))].flatMap((node) =>
      node.type === 'link' || node.type === 'definition' ? [node.url] : [],
    );
    return new Set(urls.flatMap((url) => articleSlugOf(url) ?? []));
  } catch {
    // Bài lồng nhau quá sâu không đọc được, và cũng không được chặn cả website cập nhật.
    return new Set();
  }
}

const linksOf = rememberByInput(({ articles }: Snapshot) =>
  articles
    .map((article) => ({ article, targets: linkedSlugs(article.content) }))
    .sort((a, b) => b.article.publishedAt.localeCompare(a.article.publishedAt)),
);

/** Các bài đã đăng có nhắc tới bài này, mới nhất trước (BR-51). */
export const mentionsOf = (snapshot: Snapshot, { slug }: PublicArticle): PublicArticle[] =>
  linksOf(snapshot)
    .filter(({ article, targets }) => article.slug !== slug && targets.has(slug))
    .map(({ article }) => article);
