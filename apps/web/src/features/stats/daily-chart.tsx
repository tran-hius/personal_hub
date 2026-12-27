import type { Stats } from '@personal-hub/shared';
import { DataChart } from '../../components/data-chart.tsx';

const shortDay = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const longDay = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' });

/** Lượt xem theo ngày. */
export const DailyChart = ({ daily }: { daily: Stats['daily'] }) => (
  <DataChart
    shape="area"
    caption="Views per day"
    unit="views"
    points={daily.map(({ day, views }) => ({
      key: day,
      value: views,
      name: longDay.format(new Date(day)),
      tick: shortDay.format(new Date(day)),
    }))}
  />
);
