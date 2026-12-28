import { describe, expect, test, vi } from 'vitest';
import {
  renderArticle,
  withAnchorPrefix,
} from '../src/features/markdown/render-article.server.tsx';
import { pageMeta } from '../src/features/site/page-meta.ts';
import {
  cardsOf,
  homeOf,
  notesOf,
  seriesPageOf,
  seriesPlaceOf,
  topicPageOf,
} from '../src/features/site/site-data.server.ts';
import { formatDay } from '../src/features/site/site-date.ts';
import { contentPaths } from '../src/features/site/site-paths.ts';
import { sampleSnapshot } from './support/snapshot.ts';

const slugsOf = (items: { slug: string }[]) => items.map(({ slug }) => slug);
const empty = {
  ...sampleSnapshot,
  articleCount: 0,
  articles: [],
  topics: [],
  series: [],
  site: { ...sampleSnapshot.site, aboutContent: ' ' },
};

describe('dữ liệu của các trang', () => {
  test('danh sách giữ thứ tự của máy chủ, tách bài viết và dự án, không kèm nội dung', () => {
    expect(slugsOf(cardsOf(sampleSnapshot, 'project'))).toEqual(['website-nay-duoc-lam-the-nao']);
    expect(slugsOf(cardsOf(sampleSnapshot, 'post'))).toEqual([
      'duong-di-cua-mot-no-ron',
      'gradient-descent',
      'long-nhau-qua-sau',
    ]);
    expect(cardsOf(sampleSnapshot)[0]).not.toHaveProperty('content');
  });

  test('trang chủ: bài ghim lên đầu và không lặp lại, rồi bài mới đăng, dù máy chủ xếp cũ nhất trước', () => {
    const [first] = sampleSnapshot.articles;
    if (!first) throw new Error('thiếu bài mẫu');
    const articles = ['01', '02', '03'].map((day) => ({
      ...first,
      slug: `ngay-${day}`,
      type: 'post' as const,
      pinned: day === '02',
      publishedAt: `2026-12-${day}T00:00:00.000Z`,
    }));
    const { featured, posts, projects } = homeOf({ ...sampleSnapshot, articles });
    expect(featured?.slug).toBe('ngay-02');
    expect(slugsOf(posts.articles)).toEqual(['ngay-03', 'ngay-01']);
    expect(posts.hasMore).toBe(false);
    expect(projects.articles).toEqual([]);
  });

  test('AC-60: ghi chú không lẫn vào danh sách bài, và có danh sách riêng', () => {
    const { posts, notes } = homeOf(sampleSnapshot);
    expect(slugsOf(posts.articles)).not.toContain('meo-git-stash');
    expect(slugsOf(notes)).toEqual(['meo-git-stash']);
    expect(notesOf(sampleSnapshot)).toMatchObject([
      { slug: 'meo-git-stash', content: expect.stringContaining('`git stash`') as string },
    ]);
  });

  test('mỗi chủ đề gợi ý một bài nên đọc đầu tiên: bài ghim, không có thì bài cũ nhất', () => {
    const { topics } = homeOf(sampleSnapshot);
    expect(topics.map(({ slug, startWith }) => [slug, startWith?.slug])).toEqual([
      ['hoc-may', 'duong-di-cua-mot-no-ron'],
      ['cong-cu-ai', 'website-nay-duoc-lam-the-nao'],
    ]);
  });

  test('AC-03: bài có hai chủ đề nằm ở cả hai trang chủ đề', () => {
    for (const topic of ['hoc-may', 'cong-cu-ai'])
      expect(slugsOf(topicPageOf(sampleSnapshot, topic)?.articles ?? [])).toContain(
        'website-nay-duoc-lam-the-nao',
      );
    expect(topicPageOf(sampleSnapshot, 'khong-co')).toBeNull();
  });

  test('AC-38: chuỗi giữ thứ tự, bài biết bài trước và bài sau', () => {
    const order = ['duong-di-cua-mot-no-ron', 'gradient-descent', 'website-nay-duoc-lam-the-nao'];
    expect(slugsOf(seriesPageOf(sampleSnapshot, 'hoc-may-tu-dau')?.articles ?? [])).toEqual(order);
    const places = order.map((slug) => seriesPlaceOf(sampleSnapshot, slug));
    expect(places.map((place) => [place?.part, place?.previous?.slug, place?.next?.slug])).toEqual([
      [1, undefined, order[1]],
      [2, order[0], order[2]],
      [3, order[1], undefined],
    ]);
    expect(seriesPlaceOf(sampleSnapshot, 'long-nhau-qua-sau')).toBeNull();
  });

  test('chưa có nội dung thì vẫn đủ các trang chính', () => {
    expect(contentPaths(empty)).toHaveLength(7);
  });

  test('ngày tính theo giờ Việt Nam, dù máy tạo trang ở nước khác', () => {
    expect(formatDay('2026-12-26T18:30:00.000Z')).toBe('27 Dec 2026');
  });
});

test('NFR-03: thẻ chia sẻ có tiêu đề, mô tả, ảnh và địa chỉ đầy đủ', () => {
  const image = { url: 'https://res.cloudinary.com/demo/image/upload/v1/a.png', alt: 'Image' };
  const tags = pageMeta({ path: '/posts/a', title: 'A', description: 'Mô tả', image });
  expect(tags).toContainEqual({ title: 'A | HieuTran.in' });
  expect(tags).toContainEqual({ property: 'og:url', content: 'http://localhost:5173/posts/a' });
  expect(tags).toContainEqual({
    property: 'og:image',
    content: 'https://res.cloudinary.com/demo/image/upload/c_limit,w_1200,q_auto/v1/a.png',
  });
  expect(pageMeta({ path: '/', description: 'x' })).toContainEqual({ title: 'HieuTran.in' });
});

describe('HTML tạo sẵn của bài', () => {
  const [article] = sampleSnapshot.articles;
  const html = renderArticle(article?.content ?? '', article?.references);
  const page = new DOMParser().parseFromString(html, 'text/html');

  test('có đủ bảng, code, công thức, video, nguồn, và mã nguồn của sơ đồ', () => {
    for (const selector of ['table', 'pre code .hljs-keyword', '.katex', '#source-goodfellow'])
      expect(page.querySelector(selector), selector).not.toBeNull();
    expect(page.querySelector('iframe')?.src).toBe(
      'https://www.youtube-nocookie.com/embed/aircAruvnKk',
    );
    expect(page.querySelector('[data-diagram]')?.textContent).toContain('flowchart LR');
    expect(page.querySelector('.citation a')?.getAttribute('href')).toBe('#source-goodfellow');
  });

  test('nhiều bài trên một trang: mỗi bài có tên neo riêng, link nguồn vẫn đúng chỗ', () => {
    const prefixed = withAnchorPrefix(html, 'ghi-chu');
    const other = new DOMParser().parseFromString(prefixed, 'text/html');
    expect(other.querySelector('.citation a')?.getAttribute('href')).toBe(
      '#ghi-chu-source-goodfellow',
    );
    expect(other.querySelector('#ghi-chu-source-goodfellow')).not.toBeNull();
    expect([...other.querySelectorAll('[id]')].every(({ id }) => id.startsWith('ghi-chu-'))).toBe(
      true,
    );
    // Chữ trong bài trông giống thuộc tính thì không bị đụng tới.
    const code = renderArticle('`<a id="x" href="#y">`');
    expect(withAnchorPrefix(code, 'p')).toBe(code);
  });

  test('AC-12: không có script, thuộc tính sự kiện hay link nguy hiểm', () => {
    expect(page.querySelector('script, [onerror]')).toBeNull();
    expect(html).not.toContain('javascript:');
  });

  test('bài không hiển thị được chỉ hiện thông báo, không làm dừng việc tạo trang', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(renderArticle('>'.repeat(20_000))).toContain("can't be shown");
    expect(warn).toHaveBeenCalledOnce();
  });
});
