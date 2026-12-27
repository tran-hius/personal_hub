import { STATS_DAYS, type Stats } from '@personal-hub/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { CountUp } from '../../components/count-up.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Panel } from '../../components/panel.tsx';
import { statsApi } from '../../services/insights-api.ts';
import { titleOf } from '../articles/title-of.ts';
import { DailyChart } from './daily-chart.tsx';

/** So với khoảng ngay trước đó, cùng số ngày. Chưa có gì để so thì không hiện. */
function describeChange({ total, previousTotal }: Stats, days: number): string | null {
  if (previousTotal === 0) return null;
  const percent = Math.round(((total - previousTotal) / previousTotal) * 100);
  if (percent === 0) return `Same as the previous ${days} days`;
  return `${percent > 0 ? 'Up' : 'Down'} ${Math.abs(percent)}% from the previous ${days} days`;
}

type RankingProps = {
  title: string;
  empty: string;
  rows: { key: string; label: string; views: number; to?: string }[];
};

const Ranking = ({ title, empty, rows }: RankingProps) => (
  <div className="min-w-0">
    <h3 className="mb-2 font-sans text-sm text-muted-foreground">{title}</h3>
    {rows.length === 0 && <p className="text-sm text-muted-foreground">{empty}</p>}
    <ol className="grid grid-cols-1 gap-1.5 text-sm">
      {rows.map(({ key, label, views, to }) => (
        <li key={key} className="flex items-baseline gap-3">
          {to ? (
            <Link to={to} className="min-w-0 flex-1 truncate hover:underline">
              {label}
            </Link>
          ) : (
            <span className="min-w-0 flex-1 truncate">{label}</span>
          )}
          <CountUp to={views} />
        </li>
      ))}
    </ol>
  </div>
);

function StatsBody({ stats, days }: { stats: Stats; days: number }) {
  const change = describeChange(stats, days);
  const isEmpty = stats.total === 0 && stats.previousTotal === 0;
  return (
    <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
      <div className="grid min-w-0 gap-5">
        <p>
          <span className="font-serif text-4xl font-semibold">
            <CountUp to={stats.total} />
          </span>{' '}
          {stats.total === 1 ? 'view' : 'views'}
          {(change ?? isEmpty) && (
            <span className="block text-sm text-muted-foreground">
              {change ?? "No views yet. Your own views on this device aren't counted."}
            </span>
          )}
        </p>
        <DailyChart daily={stats.daily} />
      </div>
      <div className="grid min-w-0 content-start gap-6 sm:grid-cols-2 xl:grid-cols-1">
        <Ranking
          title="Most viewed"
          empty="No posts yet."
          rows={stats.topArticles.map((article) => ({
            key: article.id,
            label: titleOf(article),
            views: article.views,
            to: `/admin/articles/${article.id}`,
          }))}
        />
        <Ranking
          title="Where readers come from"
          empty={isEmpty ? 'Nobody yet.' : 'Unknown. Most opened the link directly.'}
          rows={stats.referrers.map(({ host, views }) => ({ key: host, label: host, views }))}
        />
      </div>
    </div>
  );
}

export function StatsCard() {
  const [days, setDays] = useState<number>(STATS_DAYS[0]);
  const query = useQuery({
    queryKey: ['stats', days],
    queryFn: () => statsApi.get(days),
    // Đổi khoảng ngày thì giữ biểu đồ cũ tới khi có số mới, để khung không giật.
    placeholderData: keepPreviousData,
  });
  return (
    <Panel
      title="Views"
      action={
        <div role="group" aria-label="Time range" className="flex gap-1">
          {STATS_DAYS.map((option) => (
            <Button
              key={option}
              variant="ghost"
              size="sm"
              aria-pressed={option === days}
              className="border border-transparent aria-pressed:border-foreground aria-pressed:bg-muted"
              onClick={() => {
                setDays(option);
              }}
            >
              {option} days
            </Button>
          ))}
        </div>
      }
    >
      <div className={query.isPlaceholderData ? 'opacity-60' : undefined}>
        <QueryState query={query}>
          {(stats) => <StatsBody stats={stats} days={stats.daily.length} />}
        </QueryState>
      </div>
    </Panel>
  );
}
