import type { ReactNode } from 'react';
import { useLoaderData } from 'react-router';
import '../../styles/home.css';
import { Ascent } from '../../features/home/ascent.tsx';
import { Homecoming } from '../../features/home/homecoming.tsx';
import { RecentPosts } from '../../features/home/recent-posts.tsx';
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

type HomeSectionProps = { title: string; action?: ReactNode; children: ReactNode };

const HomeSection = ({ title, action, children }: HomeSectionProps) => (
  <section className="scroll-reveal">
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h2 className="text-3xl sm:text-4xl">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

const RecentProjects = ({ articles, hasMore }: RecentArticles) => (
  <HomeSection
    title="Recent projects"
    action={hasMore && <SectionLink to={sitePaths.projects}>View all projects</SectionLink>}
  >
    <ArticleList articles={articles} heading="h3" />
  </HomeSection>
);

export default function HomePage() {
  const { slogan, intro, posts, projects, series } = useLoaderData<typeof loader>();
  return (
    <>
      <Ascent slogan={slogan} intro={intro} />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-20 px-4 pt-16 pb-12 sm:gap-28 sm:px-6 sm:pt-24">
        <RecentPosts articles={posts.articles} />
        {projects.articles.length > 0 && <RecentProjects {...projects} />}
        {series.length > 0 && (
          <HomeSection title="Read in series">
            <SeriesLinks series={series} />
          </HomeSection>
        )}
      </div>
      <Homecoming />
    </>
  );
}
