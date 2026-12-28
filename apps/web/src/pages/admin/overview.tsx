import { adminMeta } from '../../components/admin-meta.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { NewArticleButton } from '../../features/articles/new-article-button.tsx';
import { useUsername } from '../../features/auth/use-session-status.ts';
import { ArticleCard } from '../../features/dashboard/article-card.tsx';
import { greetingAt } from '../../features/dashboard/greeting.ts';
import { TopicCard } from '../../features/dashboard/topic-card.tsx';
import { PublishingCard } from '../../features/dashboard/publishing-card.tsx';
import { RecentActivityCard } from '../../features/dashboard/recent-activity-card.tsx';
import { TrashCard } from '../../features/dashboard/trash-card.tsx';
import { SecurityCard, SecurityLink } from '../../features/security/security-card.tsx';
import { SiteBuildPanel } from '../../features/settings/site-build-panel.tsx';
import { StatsCard } from '../../features/stats/stats-card.tsx';

export const meta = adminMeta('Overview');

const today = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full' });

export default function OverviewPage() {
  const username = useUsername();
  const now = new Date();
  const greeting = greetingAt(now.getHours());
  return (
    <>
      <PageHeader title={username ? `${greeting}, ${username}` : greeting} note={today.format(now)}>
        <NewArticleButton />
      </PageHeader>
      <div className="mb-5">
        <StatsCard />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <div className="grid min-w-0 gap-5">
          <PublishingCard now={now} />
          <ArticleCard
            title="Drafts in progress"
            status="draft"
            empty="No drafts. Select New post to start."
          />
          <ArticleCard
            title="Published"
            status="published"
            empty="Nothing published yet. Published posts will show up here."
          />
        </div>
        <div className="grid min-w-0 gap-5">
          <SiteBuildPanel />
          <SecurityCard action={<SecurityLink />} />
          <TopicCard />
          <TrashCard />
          <RecentActivityCard />
        </div>
      </div>
    </>
  );
}
