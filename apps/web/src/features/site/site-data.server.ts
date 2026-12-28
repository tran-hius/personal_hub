import type { PublicArticle, PublicSeries, Snapshot } from '@personal-hub/shared';
import { mentionsOf } from './mentions.server.ts';

const HOME_POSTS = 5;
const HOME_NOTES = 4;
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

/** Ghi chú mới nhất trước, kèm cả nội dung vì trang ghi chú hiện đủ. */
export const notesOf = ({ articles }: Snapshot): PublicArticle[] =>
  articles
    .filter(({ type }) => type === 'note')
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

/** Bài nên đọc đầu tiên: bài ghim, không có thì bài cũ nhất, vì bài sau hay dựa vào bài trước. */
function firstToRead(articles: ArticleCardData[], topic: string): ArticleCardData | undefined {
  return articles
    .filter(({ topics }) => topics.some(({ slug }) => slug === topic))
    .sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || a.publishedAt.localeCompare(b.publishedAt),
    )[0];
}

function topicPathsOf(snapshot: Snapshot) {
  const articles = cardsOf(snapshot).filter(({ type }) => type !== 'note');
  return snapshot.topics.map((topic) => {
    const first = firstToRead(articles, topic.slug);
    return { ...topic, startWith: first ? { slug: first.slug, title: first.title } : null };
  });
}
export type TopicPath = ReturnType<typeof topicPathsOf>[number];

export function homeOf(snapshot: Snapshot) {
  const { slogan, intro, nowLearning, nowLearningAt } = snapshot.site;
  // Bài ghim đứng đầu danh sách này, nên bài đầu tiên không ghim nghĩa là chưa ghim bài nào.
  const [top] = recentOf(snapshot).filter(({ type }) => type !== 'note');
  const featured = top?.pinned ? top : null;
  const withoutFeatured = (type: PublicArticle['type']) =>
    recentOf(snapshot, type).filter(({ slug }) => slug !== featured?.slug);
  return {
    slogan,
    intro,
    featured,
    posts: newest(withoutFeatured('post'), HOME_POSTS),
    notes: notesOf(snapshot).slice(0, HOME_NOTES).map(toCard),
    projects: newest(withoutFeatured('project'), HOME_PROJECTS),
    series: seriesListOf(snapshot),
    topics: topicPathsOf(snapshot),
    now: nowLearning === '' ? null : { text: nowLearning, updatedAt: nowLearningAt },
  };
}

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
function relatedTo(
  { articles }: Snapshot,
  article: PublicArticle,
  shown: PublicArticle[],
): ArticleCardData[] {
  const own = new Set(article.topics.map(({ slug }) => slug));
  return articles
    .filter((other) => other.slug !== article.slug && !shown.includes(other))
    .map((other) => ({ other, shared: other.topics.filter(({ slug }) => own.has(slug)).length }))
    .filter(({ shared }) => shared > 0)
    .sort((a, b) => b.shared - a.shared || b.other.publishedAt.localeCompare(a.other.publishedAt))
    .slice(0, RELATED)
    .map(({ other }) => toCard(other));
}

/** Đường đi tiếp ở cuối bài. Bài đã có ở phần trên thì không lặp lại ở phần dưới. */
export function readNextOf(snapshot: Snapshot, article: PublicArticle) {
  const mentions = mentionsOf(snapshot, article);
  return {
    mentions: mentions.map(({ slug, title }) => ({ slug, title })),
    related: relatedTo(snapshot, article, mentions),
  };
}
export type ReadNext = ReturnType<typeof readNextOf>;

type SeriesStep = Pick<PublicArticle, 'slug' | 'title'>;

/** Vị trí của bài trong chuỗi, kèm bài trước và bài sau. `null` khi bài không thuộc chuỗi nào. */
export function seriesPlaceOf({ series, articles }: Snapshot, slug: string) {
  const owner = series.find((candidate) => candidate.articles.includes(slug));
  if (!owner) return null;
  const index = owner.articles.indexOf(slug);
  const titles = new Map(articles.map((article) => [article.slug, article.title]));
  const steps = owner.articles.map((partSlug): SeriesStep => ({
    slug: partSlug,
    title: titles.get(partSlug) ?? '',
  }));
  return {
    slug: owner.slug,
    name: owner.name,
    part: index + 1,
    steps,
    previous: steps[index - 1] ?? null,
    next: steps[index + 1] ?? null,
  };
}
export type SeriesPlace = NonNullable<ReturnType<typeof seriesPlaceOf>>;
