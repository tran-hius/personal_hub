import type { RecordViewInput, Stats } from '@personal-hub/shared';
import type { ArticleQueries } from '../interfaces/article-queries.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import type { DayRange, ViewRepository } from '../interfaces/view-repository.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { clientKey } from '../utils/client-key.ts';
import { addDays, formatDay, vietnamDay } from '../utils/day.ts';
import { FixedWindowCounter } from '../utils/fixed-window-counter.ts';

const DAY_MS = 24 * 60 * 60_000;
const TOP_ARTICLES = 5;
const TOP_REFERRERS = 8;
/** Trình duyệt đã tự đếm một lần mỗi ngày. Mức này chỉ chặn người cố tình thổi số, vẫn chừa chỗ cho cả lớp dùng chung mạng. */
const MAX_PER_NETWORK_AND_ARTICLE = 20;
/** Tên trang giới thiệu do người gọi gửi tới, nên phải chặn việc bịa ra vô số tên để làm đầy database. */
const MAX_REFERRERS_PER_DAY = 200;
const MAX_NEW_REFERRERS_PER_NETWORK = 10;
/** Quá chừng này cặp mạng và bài trong một ngày thì thôi đếm thêm, để bộ nhớ không bị làm đầy. */
const MAX_TRACKED = 50_000;
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;

type Dependencies = {
  views: ViewRepository;
  queries: ArticleQueries;
  articles: ArticleRepository;
  clock: Clock;
};
export type Visitor = { ip: string | undefined; userAgent: string | undefined };

const sum = (rows: { views: number }[]) => rows.reduce((total, { views }) => total + views, 0);

/** Đếm lượt đọc. Không lưu địa chỉ mạng, cookie hay bất cứ thứ gì nhận ra được người đọc. */
export class StatsService {
  readonly #dependencies: Dependencies;
  readonly #recent = new FixedWindowCounter(DAY_MS, MAX_TRACKED);
  readonly #newReferrers = new FixedWindowCounter(DAY_MS, MAX_TRACKED);

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async record(slug: string, { referrer }: RecordViewInput, visitor: Visitor): Promise<void> {
    const { views, queries, clock } = this.#dependencies;
    const articleId = await queries.findPublicId(slug);
    if (articleId === null) throw new AppError('NOT_FOUND');
    if (!visitor.userAgent || BOT.test(visitor.userAgent)) return;
    const network = clientKey(visitor.ip);
    const { count } = this.#recent.hit(`${network} ${articleId}`, clock());
    if (count > MAX_PER_NETWORK_AND_ARTICLE) return;

    const day = vietnamDay(clock());
    const isCounted = referrer !== null && (await this.#acceptsReferrer(referrer, day, network));
    await views.record({ articleId, day, referrer: isCounted ? referrer : null });
  }

  /** Tên đã có trong ngày thì luôn cộng tiếp. Tên mới thì có giới hạn. */
  async #acceptsReferrer(host: string, day: Date, network: string): Promise<boolean> {
    const { views, clock } = this.#dependencies;
    if (await views.hasReferrer(day, host)) return true;
    if (this.#newReferrers.hit(network, clock()).count > MAX_NEW_REFERRERS_PER_NETWORK)
      return false;
    return (await views.countReferrers(day)) < MAX_REFERRERS_PER_DAY;
  }

  async summarize(days: number): Promise<Stats> {
    const { views } = this.#dependencies;
    const until = addDays(vietnamDay(this.#dependencies.clock()), 1);
    const range = { from: addDays(until, -days), until };
    const previous = { from: addDays(range.from, -days), until: range.from };
    const [counted, before, referrers] = await Promise.all([
      views.countByDay(range),
      views.countByDay(previous),
      views.topReferrers(range, TOP_REFERRERS),
    ]);
    const viewsOn = new Map(counted.map((row) => [row.key.getTime(), row.views]));
    return {
      daily: Array.from({ length: days }, (_, index) => {
        const day = addDays(range.from, index);
        return { day: formatDay(day), views: viewsOn.get(day.getTime()) ?? 0 };
      }),
      total: sum(counted),
      previousTotal: sum(before),
      topArticles: await this.#topArticles(range),
      referrers: referrers.map(({ key, views: count }) => ({ host: key, views: count })),
    };
  }

  async #topArticles(range: DayRange): Promise<Stats['topArticles']> {
    const { views, articles } = this.#dependencies;
    const rows = await views.topArticles(range, TOP_ARTICLES);
    const found = await Promise.all(rows.map(({ key }) => articles.find(key)));
    return rows.flatMap(({ key, views: count }, index) => {
      const title = found[index]?.title;
      return title === undefined ? [] : [{ id: key, title, views: count }];
    });
  }
}
