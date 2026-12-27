import { SITE_ORIGIN } from '../../features/site/page-meta.ts';

export const loader = () =>
  new Response(
    `User-agent: *\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`,
    { headers: { 'Content-Type': 'text/plain' } },
  );
