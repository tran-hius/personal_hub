import type { PublicArticle } from '@personal-hub/shared';
import { toPlainText } from '@personal-hub/shared/markdown';
import type { SearchEntry } from './search-articles.ts';

/** Bài lồng nhau quá sâu không đọc được thì vẫn tìm được theo tiêu đề. */
function safeText(content: string): string {
  try {
    return toPlainText(content);
  } catch {
    return '';
  }
}

export const toSearchEntries = (articles: PublicArticle[]): SearchEntry[] =>
  articles.map(({ slug, type, title, excerpt, topics, content }) => ({
    slug,
    type,
    title,
    excerpt,
    topics: topics.map(({ name }) => name),
    text: safeText(content),
  }));
