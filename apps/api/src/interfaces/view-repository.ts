import type { Transaction } from './transaction-runner.ts';

/** Từ ngày `from` tới trước ngày `until`. Mỗi ngày là một mốc 0 giờ, xem `utils/day.ts`. */
export type DayRange = { from: Date; until: Date };
export type ViewCount<K> = { key: K; views: number };

export interface ViewRepository {
  /** Cộng một lượt. `referrer` là `null` thì chỉ cộng cho bài. */
  record(view: { articleId: string; day: Date; referrer: string | null }): Promise<void>;
  /** Số trang giới thiệu khác nhau đã ghi trong ngày. */
  countReferrers(day: Date): Promise<number>;
  hasReferrer(day: Date, host: string): Promise<boolean>;
  /** Ngày không có lượt nào thì không có trong kết quả. Cũ trước. */
  countByDay(range: DayRange): Promise<ViewCount<Date>[]>;
  /** Nhiều lượt trước. */
  topArticles(range: DayRange, limit: number): Promise<ViewCount<string>[]>;
  topReferrers(range: DayRange, limit: number): Promise<ViewCount<string>[]>;
  deleteArticle(articleId: string, transaction: Transaction): Promise<void>;
}
