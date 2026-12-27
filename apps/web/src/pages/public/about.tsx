import { useLoaderData } from 'react-router';
import readingBoy from '../../features/about/reading-boy.svg';
import { ArticleHtml } from '../../features/markdown/article-html.tsx';
import { renderArticle } from '../../features/markdown/render-article.server.tsx';
import { pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { sitePaths } from '../../features/site/site-paths.ts';
import { loadSnapshot } from '../../services/snapshot.server.ts';

export async function loader() {
  const { aboutContent } = (await loadSnapshot()).site;
  return { html: aboutContent.trim() === '' ? null : renderArticle(aboutContent) };
}

export const meta = () =>
  pageMeta({
    path: sitePaths.about,
    title: 'About',
    description: 'About me and this website.',
  });

export default function AboutPage() {
  const { html } = useLoaderData<typeof loader>();
  return (
    <div className="mx-auto max-w-[44rem]">
      <PageTitle title="About" />
      <img
        src={readingBoy}
        alt="A boy in a red scarf sits on a hill at night, reading a softly glowing book."
        width={960}
        height={540}
        className="-mt-6 mb-10 h-auto w-full"
      />
      {html ? <ArticleHtml html={html} /> : <p>Nothing here yet.</p>}
    </div>
  );
}
