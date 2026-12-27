import { z } from 'zod';
import type { NewsSource, PageReader } from '../../interfaces/research.ts';
import { defineTool, type WritingTool } from './writing-tool.ts';

/** Bỏ phần sau `#`, để cùng một trang viết hai cách vẫn là một. */
export function normalizeUrl(value: string): string | null {
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  url.hash = '';
  return url.href;
}

const searchNews = (news: NewsSource) =>
  defineTool({
    name: 'search_news',
    description:
      'Search technology news shared in the last 45 days. Use 1 to 4 short English keywords. Returns titles and links; read a page before using its facts.',
    input: z.strictObject({ query: z.string().trim().min(1).max(120) }),
    label: ({ query }) => `Searching news for "${query}"`,
    run: async ({ query }, { signal, rememberFound }) => {
      const items = await news.search(query, signal);
      rememberFound(items.flatMap(({ url }) => normalizeUrl(url) ?? []));
      return { output: { items } };
    },
  });

/**
 * Chỉ mở trang mà chủ trang đã gửi hoặc vừa tìm thấy. Nhờ vậy, một trang độc không thể xúi trợ lý
 * gửi nội dung bản nháp ra ngoài bằng cách ghép nó vào một địa chỉ mới.
 */
const readPage = (pages: PageReader) =>
  defineTool({
    name: 'read_page',
    description:
      'Read the text of one web page. Only links from search_news or links the owner sent can be read.',
    input: z.strictObject({ url: z.string().max(2000) }),
    label: ({ url }) => `Reading ${URL.canParse(url) ? new URL(url).hostname : 'a page'}`,
    run: async ({ url }, { signal, canRead }) => {
      const address = normalizeUrl(url);
      if (address === null || !canRead(address))
        throw new Error('Only links from search_news or links the owner sent can be read');
      return { output: await pages.read(address, signal) };
    },
  });

export const researchTools = (news: NewsSource, pages: PageReader): WritingTool[] => [
  searchNews(news),
  readPage(pages),
];
