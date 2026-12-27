import type { ArticleListItem } from '@personal-hub/shared';
import type { DataPoint } from '../../components/data-chart.tsx';

const MONTHS = 12;
const monthInVietnam = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
});
const longMonth = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const shortMonth = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
/** Dạng `2026-12`, theo giờ Việt Nam. */
const monthOf = (date: Date) => monthInVietnam.format(date).slice(0, 7);

/** Số bài đang đăng theo tháng đăng, 12 tháng gần nhất, tháng này ở cuối. */
export function postsByMonth(articles: ArticleListItem[], now: Date): DataPoint[] {
  const [year = 0, month = 0] = monthOf(now).split('-').map(Number);
  const published = articles.flatMap(({ publishedAt }) =>
    publishedAt ? monthOf(new Date(publishedAt)) : [],
  );
  return Array.from({ length: MONTHS }, (_, index) => {
    const start = new Date(Date.UTC(year, month - MONTHS + index, 1));
    const key = start.toISOString().slice(0, 7);
    return {
      key,
      value: published.filter((candidate) => candidate === key).length,
      name: longMonth.format(start),
      tick: shortMonth.format(start),
    };
  });
}
