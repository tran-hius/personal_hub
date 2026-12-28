import type { PublicArticle, Snapshot } from '@personal-hub/shared';
import { useEffect } from 'react';
import { useLoaderData, type LoaderFunctionArgs, type MetaFunction } from 'react-router';
import { cn } from '../../components/ui/cn.ts';
import { ArticleHtml } from '../../features/markdown/article-html.tsx';
import { renderArticle } from '../../features/markdown/render-article.server.tsx';
import { tableOfContents } from '../../features/markdown/headings.ts';
import { useReadingPlace } from '../../features/reading/use-reading-place.ts';
import { ArticleEnd } from '../../features/site/article-end.tsx';
import { ArticleMeta } from '../../features/site/article-meta.tsx';
import { CoverImage } from '../../features/site/cover-image.tsx';
import { loadPage } from '../../features/site/load-page.server.ts';
import { NOT_FOUND_META, pageMeta } from '../../features/site/page-meta.ts';
import { SeriesLabel, SeriesNavigation } from '../../features/site/series-navigation.tsx';
import { TableOfContents } from '../../features/site/table-of-contents.tsx';
import { readNextOf, seriesPlaceOf, toCard } from '../../features/site/site-data.server.ts';
import { formatDay } from '../../features/site/site-date.ts';
import { sitePaths } from '../../features/site/site-paths.ts';
import { rememberByInput } from '../../services/remember.ts';
import { recordView } from '../../features/stats/record-view.ts';

/** Không gửi cả nội dung gốc cho người đọc, chỉ gửi HTML đã dựng. */
const renderersOf = rememberByInput(({ glossary }: Snapshot) =>
  rememberByInput(({ content, references }: PublicArticle) => ({
    html: renderArticle(content, references, glossary),
    contents: tableOfContents(content),
  })),
);
/** Bài ngắn thì mục lục chỉ thêm rối. */
const MIN_HEADINGS = 3;

const toPage = (snapshot: Snapshot, article: PublicArticle) => ({
  article: { ...toCard(article), contentUpdatedAt: article.contentUpdatedAt },
  ...renderersOf(snapshot)(article),
  intro: snapshot.site.intro,
  hasAbout: snapshot.site.aboutContent.trim() !== '',
  readNext: readNextOf(snapshot, article),
  series: seriesPlaceOf(snapshot, article.slug),
});

export const loader = ({ params }: LoaderFunctionArgs) =>
  loadPage((snapshot) => {
    const article = snapshot.articles.find(({ slug }) => slug === params.slug);
    return article ? toPage(snapshot, article) : null;
  });

export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
  if (!loaderData) return NOT_FOUND_META;
  const { slug, title, excerpt, cover } = loaderData.article;
  const path = sitePaths.article(slug);
  return pageMeta({ path, title, description: excerpt || title, image: cover, type: 'article' });
};

export { MissingPage as ErrorBoundary } from '../../features/site/not-found.tsx';

type ArticleHeaderProps = Pick<ReturnType<typeof toPage>, 'article' | 'series'>;

function ArticleHeader({ article, series }: ArticleHeaderProps) {
  const { type, title, excerpt, publishedAt, contentUpdatedAt } = article;
  const updatedDay = formatDay(contentUpdatedAt);
  return (
    <header className="mb-10 grid grid-cols-1 gap-5">
      {series && <SeriesLabel place={series} article={article.slug} />}
      {/* Tên và mô tả của ghi chú lấy từ chính nội dung, nên hiện ra là lặp lại. */}
      <h1
        className={cn(
          'text-4xl leading-tight wrap-anywhere sm:text-5xl sm:leading-tight',
          type === 'note' && 'sr-only',
        )}
      >
        {title}
      </h1>
      {type !== 'note' && (
        <p className="text-xl leading-relaxed wrap-anywhere text-muted-foreground">{excerpt}</p>
      )}
      <div className="grid gap-1">
        <ArticleMeta article={article} />
        {updatedDay !== formatDay(publishedAt) && (
          <p className="text-sm text-muted-foreground">
            Updated <time dateTime={contentUpdatedAt}>{updatedDay}</time>
          </p>
        )}
      </div>
    </header>
  );
}

export default function ArticlePage() {
  const page = useLoaderData<typeof loader>();
  const { article, html, contents, series } = page;
  const { slug, cover } = article;
  useEffect(() => {
    recordView(slug);
  }, [slug]);
  const bodyRef = useReadingPlace(article);
  const hasContents = contents.length >= MIN_HEADINGS;
  return (
    <div
      className={cn(
        'mx-auto max-w-[44rem]',
        hasContents && 'xl:grid xl:max-w-[62rem] xl:grid-cols-[14rem_minmax(0,44rem)] xl:gap-16',
      )}
    >
      <div aria-hidden="true" className="reading-progress" />
      {hasContents && <TableOfContents items={contents} />}
      <article className="min-w-0">
        <ArticleHeader article={article} series={series} />
        {cover && (
          <CoverImage
            cover={cover}
            width={704}
            isFirst
            className="mb-10 h-auto w-full rounded-xl"
          />
        )}
        <div ref={bodyRef}>
          <ArticleHtml key={slug} html={html} />
        </div>
        {series && <SeriesNavigation place={series} />}
        <ArticleEnd intro={page.intro} hasAbout={page.hasAbout} {...page.readNext} />
      </article>
    </div>
  );
}
