import { SITE_ORIGIN } from '../../features/site/page-meta.ts';
import { contentPaths, sitePaths } from '../../features/site/site-paths.ts';
import { loadSnapshot } from '../../services/snapshot.server.ts';

/** Đường dẫn chỉ gồm chữ thường, số và gạch ngang, nên không có ký tự nào phải đổi trong XML. */
export async function loader() {
  const snapshot = await loadSnapshot();
  const updatedAt = new Map(
    snapshot.articles.map(({ slug, contentUpdatedAt }) => [
      sitePaths.article(slug),
      contentUpdatedAt,
    ]),
  );
  const urls = contentPaths(snapshot).map((path) => {
    const lastmod = updatedAt.get(path);
    return `<url><loc>${SITE_ORIGIN}${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
