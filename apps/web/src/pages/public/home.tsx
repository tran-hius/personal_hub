import { useLoaderData } from 'react-router';
import { cn } from '../../components/ui/cn.ts';
import '../../styles/home.css';
import { Ascent } from '../../features/home/ascent.tsx';
import { FeaturedPost } from '../../features/home/featured-post.tsx';
import { HomeSection } from '../../features/home/home-section.tsx';
import { Homecoming } from '../../features/home/homecoming.tsx';
import { NowLearning } from '../../features/home/now-learning.tsx';
import { RecentNotes } from '../../features/home/recent-notes.tsx';
import { RecentPosts } from '../../features/home/recent-posts.tsx';
import { TopicPaths } from '../../features/home/topic-paths.tsx';
import { ContinueReading } from '../../features/reading/continue-reading.tsx';
import { ArticleList } from '../../features/site/article-list.tsx';
import { pageMeta } from '../../features/site/page-meta.ts';
import { SectionLink } from '../../features/site/section-link.tsx';
import { SeriesLinks } from '../../features/site/series-links.tsx';
import { homeOf, type RecentArticles } from '../../features/site/site-data.server.ts';
import { sitePaths } from '../../features/site/site-paths.ts';
import { loadSnapshot } from '../../services/snapshot.server.ts';

export async function loader() {
  return homeOf(await loadSnapshot());
}
type HomeData = Awaited<ReturnType<typeof loader>>;

export const meta = ({ loaderData }: { loaderData: HomeData | undefined }) =>
  pageMeta({
    path: sitePaths.home,
    description:
      (loaderData?.intro ?? loaderData?.slogan) || 'Posts, notes and projects on HieuTran.in.',
  });

const RecentProjects = ({ articles, hasMore }: RecentArticles) => (
  <HomeSection
    title="Recent projects"
    action={hasMore && <SectionLink to={sitePaths.projects}>View all projects</SectionLink>}
  >
    <ArticleList articles={articles} heading="h3" />
  </HomeSection>
);

type WritingProps = Pick<HomeData, 'featured' | 'posts' | 'notes'>;

/** Bài và ghi chú đứng cạnh nhau. Chỉ nói "chưa có bài" khi thật sự chưa có gì để đọc. */
function Writing({ featured, posts: { articles }, notes }: WritingProps) {
  const isEmpty = !featured && articles.length + notes.length === 0;
  const parts = [
    (articles.length > 0 || isEmpty) && <RecentPosts key="posts" articles={articles} />,
    notes.length > 0 && <RecentNotes key="notes" notes={notes} />,
  ].filter((part) => part !== false);
  if (parts.length === 0) return null;
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-20',
        parts.length > 1 && 'xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-16',
      )}
    >
      {parts}
    </div>
  );
}

export default function HomePage() {
  const { slogan, intro, projects, series, topics, now, ...writing } =
    useLoaderData<typeof loader>();
  return (
    <>
      <Ascent slogan={slogan} intro={intro} />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-20 px-4 pt-16 pb-12 sm:gap-28 sm:px-6 sm:pt-24">
        <ContinueReading />
        {writing.featured && <FeaturedPost article={writing.featured} />}
        <Writing {...writing} />
        {projects.articles.length > 0 && <RecentProjects {...projects} />}
        {series.length > 0 && (
          <HomeSection title="Read in series">
            <SeriesLinks series={series} />
          </HomeSection>
        )}
        {topics.length > 0 && <TopicPaths topics={topics} />}
        {now && <NowLearning {...now} />}
      </div>
      <Homecoming />
    </>
  );
}
