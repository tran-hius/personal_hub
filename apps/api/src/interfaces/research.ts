export type NewsItem = { title: string; url: string; publishedAt: string; points: number };

export interface NewsSource {
  search(query: string, signal: AbortSignal): Promise<NewsItem[]>;
}

export type WebPage = { url: string; title: string; text: string };

export interface PageReader {
  read(url: string, signal: AbortSignal): Promise<WebPage>;
}
