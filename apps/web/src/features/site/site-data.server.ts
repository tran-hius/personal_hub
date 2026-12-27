import type { PublicArticle, PublicSeries, Snapshot } from '@personal-hub/shared';

const HOME_POSTS = 5;
const HOME_PROJECTS = 4;

/** Phần của một bài mà danh sách cần. Bỏ nội dung, vì nó làm mỗi trang danh sách nặng thêm nhiều lần. */
export const toCard = (article: PublicArticle) => ({
  slug: article.slug,
  type: article.type,
  title: article.title,
  excerpt: article.excerpt,
  cover: article.cover,
  topics: article.topics,
  pinned: article.pinned,
  publishedAt: article.publishedAt,
  readingMinutes: article.readingMinutes,
});
export type ArticleCardData = ReturnType<typeof toCard>;

export const cardsOf = ({ articles }: Snapshot, type?: PublicArticle['type']): ArticleCardData[] =>
  articles.filter((article) => type === undefined || article.type === type).map(toCard);

const seriesSummary = ({ slug, name, description, articles }: PublicSeries) => ({
  slug,
  name,
  description,
  articleCount: articles.length,
});
export type SeriesSummary = ReturnType<typeof seriesSummary>;

export const seriesListOf = ({ series }: Snapshot): SeriesSummary[] => series.map(seriesSummary);

const byNewest = (a: ArticleCardData, b: ArticleCardData) =>
  Number(b.pinned) - Number(a.pinned) || b.publishedAt.localeCompare(a.publishedAt);

/** Bài ghim, rồi tới bài mới đăng, dù các trang danh sách đang chọn kiểu sắp xếp nào. */
const recentOf = (snapshot: Snapshot, type?: PublicArticle['type']) =>
  cardsOf(snapshot, type).sort(byNewest);

function newest(all: ArticleCardData[], limit: number) {
  return { articles: all.slice(0, limit), hasMore: all.length > limit };
}
export type RecentArticles = ReturnType<typeof newest>;

export const homeOf = (snapshot: Snapshot) => ({
  slogan: snapshot.site.slogan,
  intro: snapshot.site.intro,
  posts: newest(recentOf(snapshot, 'post'), HOME_POSTS),
  projects: newest(recentOf(snapshot, 'project'), HOME_PROJECTS),
  series: seriesListOf(snapshot),
});

export function topicPageOf(snapshot: Snapshot, slug: string | undefined) {
  const topic = snapshot.topics.find((candidate) => candidate.slug === slug);
  if (!topic) return null;
  const articles = snapshot.articles.filter(({ topics }) =>
    topics.some((candidate) => candidate.slug === slug),
  );
  return { topic, articles: articles.map(toCard) };
}

export function seriesPageOf(snapshot: Snapshot, slug: string | undefined) {
  const series = snapshot.series.find((candidate) => candidate.slug === slug);
  if (!series) return null;
  const bySlug = new Map(snapshot.articles.map((article) => [article.slug, article]));
  const articles = series.articles.flatMap((articleSlug) => bySlug.get(articleSlug) ?? []);
  return { series: seriesSummary(series), articles: articles.map(toCard) };
}

const RELATED = 3;

/** Bài nên đọc tiếp: chung nhiều chủ đề nhất trước, rồi tới bài mới. Bài không chung chủ đề nào thì bỏ qua. */
export function relatedTo({ articles }: Snapshot, article: PublicArticle): ArticleCardData[] {
  const own = new Set(article.topics.map(({ slug }) => slug));
  return articles
    .filter(({ slug }) => slug !== article.slug)
    .map((other) => ({ other, shared: other.topics.filter(({ slug }) => own.has(slug)).length }))
    .filter(({ shared }) => shared > 0)
    .sort((a, b) => b.shared - a.shared || b.other.publishedAt.localeCompare(a.other.publishedAt))
    .slice(0, RELATED)
    .map(({ other }) => toCard(other));
}

type SeriesStep = Pick<PublicArticle, 'slug' | 'title'>;

/** Vị trí của bài trong chuỗi, kèm bài trước và bài sau. `null` khi bài không thuộc chuỗi nào. */
export function seriesPlaceOf({ series, articles }: Snapshot, slug: string) {
  const owner = series.find((candidate) => candidate.articles.includes(slug));
  if (!owner) return null;
  const index = owner.articles.indexOf(slug);
  const stepAt = (position: number): SeriesStep | null => {
    const found = articles.find((article) => article.slug === owner.articles[position]);
    return found ? { slug: found.slug, title: found.title } : null;
  };
  return {
    slug: owner.slug,
    name: owner.name,
    part: index + 1,
    total: owner.articles.length,
    previous: index > 0 ? stepAt(index - 1) : null,
    next: stepAt(index + 1),
  };
}
export type SeriesPlace = NonNullable<ReturnType<typeof seriesPlaceOf>>;
