import { SITE_NAME, type PublicArticle, type Snapshot } from '@personal-hub/shared';
import { SITE_ORIGIN } from './page-meta.ts';
import { sitePaths } from './site-paths.ts';

const MAX_ITEMS = 30;
const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

/** XML không cho phép ký tự điều khiển, kể cả khi viết dạng mã, nên phải bỏ hẳn. */
const escapeXml = (text: string): string =>
  text

    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .toWellFormed()
    .replace(/[&<>]/g, (character) => ESCAPES[character] ?? character);

const element = (name: string, text: string) => `<${name}>${escapeXml(text)}</${name}>`;

function itemOf({ slug, title, excerpt, publishedAt, topics }: PublicArticle): string {
  const link = SITE_ORIGIN + sitePaths.article(slug);
  return [
    '<item>',
    element('title', title),
    element('link', link),
    element('guid', link),
    element('pubDate', new Date(publishedAt).toUTCString()),
    element('description', excerpt || title),
    ...topics.map(({ name }) => element('category', name)),
    '</item>',
  ].join('');
}

/** RSS 2.0: các bài mới đăng nhất thuộc mọi loại, để ứng dụng đọc tin báo khi có bài mới. */
export function feedOf({ articles, site }: Snapshot): string {
  const newest = articles.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    element('title', SITE_NAME),
    element('link', SITE_ORIGIN + sitePaths.home),
    element('description', site.intro || site.slogan || SITE_NAME),
    `<atom:link href="${SITE_ORIGIN}${sitePaths.feed}" rel="self" type="application/rss+xml"/>`,
    ...newest.slice(0, MAX_ITEMS).map(itemOf),
    '</channel></rss>',
    '',
  ].join('\n');
}
