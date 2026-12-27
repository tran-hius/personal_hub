import { z } from 'zod';
import type { NewsItem, NewsSource } from '../interfaces/research.ts';
import type { Clock } from '../types/clock.ts';

const URL_BASE = 'https://hn.algolia.com/api/v1/search';
const TIMEOUT_MS = 10_000;
const RECENT_DAYS = 45;
const DAY_SECONDS = 24 * 60 * 60;

const resultSchema = z.object({
  hits: z.array(
    z.object({
      title: z.string(),
      url: z.string().nullish(),
      points: z.number().nullish(),
      created_at: z.string(),
    }),
  ),
});

/** Tin công nghệ được chia sẻ trên Hacker News. Miễn phí và không cần khóa. */
export class HackerNewsSource implements NewsSource {
  readonly #clock: Clock;

  constructor(clock: Clock) {
    this.#clock = clock;
  }

  async search(query: string, signal: AbortSignal): Promise<NewsItem[]> {
    const since = Math.floor(this.#clock().getTime() / 1000) - RECENT_DAYS * DAY_SECONDS;
    const parameters = new URLSearchParams({
      query,
      tags: 'story',
      hitsPerPage: '12',
      numericFilters: `created_at_i>${since}`,
    });
    const response = await fetch(`${URL_BASE}?${parameters.toString()}`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
    if (!response.ok) throw new Error(`The news search answered HTTP ${response.status}`);
    const { hits } = resultSchema.parse(await response.json());
    return hits.flatMap(({ title, url, points, created_at: publishedAt }) =>
      url ? [{ title, url, publishedAt, points: points ?? 0 }] : [],
    );
  }
}
