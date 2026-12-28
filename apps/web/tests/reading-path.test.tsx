import type { PublicArticle, Snapshot } from '@personal-hub/shared';
import { cleanup, render, renderHook, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { finishedPosts, useFinishedPosts } from '../src/features/reading/finished-posts.ts';
import { useReadingPlace } from '../src/features/reading/use-reading-place.ts';
import { ArticleEnd } from '../src/features/site/article-end.tsx';
import { readNextOf, seriesPlaceOf } from '../src/features/site/site-data.server.ts';
import { SeriesBar, SeriesNextPart } from '../src/features/site/series-progress.tsx';
import { sampleSnapshot } from './support/snapshot.ts';

const inRouter = (page: React.ReactNode) => render(<MemoryRouter>{page}</MemoryRouter>);
beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('BR-51: các bài nhắc tới bài này', () => {
  const [base] = sampleSnapshot.articles;
  if (!base) throw new Error('thiếu bài mẫu');
  const articleOf = (slug: string, content: string, day: number): PublicArticle => ({
    ...base,
    slug,
    title: `Bài ${slug}`,
    content,
    publishedAt: `2026-12-${day}T00:00:00.000Z`,
  });
  const target = articleOf('dich', 'Tự nhắc [mình](/posts/dich)', 10);
  const mentionsFrom = (...contents: string[]) => {
    const others = contents.map((content, index) => articleOf(`n${index}`, content, 11 + index));
    const snapshot: Snapshot = { ...sampleSnapshot, articles: [target, ...others] };
    return readNextOf(snapshot, target);
  };

  test('link trong trang, link đầy đủ, link kiểu [chữ][tên] đều tính, mới nhất trước', () => {
    const { mentions, related } = mentionsFrom(
      '[a](/posts/dich)',
      'Xem http://localhost:5173/posts/dich/ nhé',
      '[a][b]\n\n[b]: /posts/dich#phan-2',
      '[a](/posts/dich) và [lần nữa](/posts/dich)',
    );
    expect(mentions.map(({ slug }) => slug)).toEqual(['n3', 'n2', 'n1', 'n0']);
    expect(related).toEqual([]);
  });

  test('link trong code, trang khác, bài khác và chính nó thì không tính', () => {
    const { mentions, related } = mentionsFrom(
      '`[a](/posts/dich)`',
      '[a](https://khac.vn/posts/dich)',
      '[a](/posts/dich-khac) [b](/topics/dich)',
      '>'.repeat(20_000),
    );
    expect(mentions).toEqual([]);
    expect(related.length).toBeGreaterThan(0);
  });

  test('có thì hiện ở cuối bài, không có thì không hiện tiêu đề trống', () => {
    const end = { intro: '', hasAbout: false, related: [] };
    inRouter(<ArticleEnd {...end} mentions={[{ slug: 'n0', title: 'Bài n0' }]} />);
    screen.getByRole('region', { name: 'Mentioned in' });
    expect(screen.getByRole('link', { name: 'Bài n0' }).getAttribute('href')).toBe('/posts/n0');
    cleanup();
    inRouter(<ArticleEnd {...end} mentions={[]} />);
    expect(screen.queryByText('Mentioned in')).toBeNull();
  });
});

describe('BR-55: tiến độ chuỗi bài', () => {
  const place = seriesPlaceOf(sampleSnapshot, 'gradient-descent');
  if (!place) throw new Error('thiếu chuỗi');
  const slugs = place.steps.map(({ slug }) => slug);

  test('đọc hết thì nhớ, mới đọc một nửa thì chưa', () => {
    vi.useFakeTimers();
    const box = { top: 0, height: 5000 };
    const element = document.createElement('div');
    element.getBoundingClientRect = () => box as DOMRect;
    const { result } = renderHook(() => useReadingPlace({ slug: 'a', title: 'A' }));
    result.current.current = element;
    const scrollTo = (top: number) => {
      box.top = top;
      window.dispatchEvent(new Event('scroll'));
      vi.advanceTimersByTime(600);
    };
    scrollTo(-2000);
    expect(finishedPosts.list()).toEqual([]);
    scrollTo(-4900);
    expect(finishedPosts.list()).toEqual(['a']);
  });

  test('bài ngắn hiện hết ngay từ đầu thì không cần cuộn', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useReadingPlace({ slug: 'ngan', title: 'A' }));
    result.current.current = document.createElement('div');
    vi.advanceTimersByTime(600);
    expect(finishedPosts.list()).toEqual(['ngan']);
  });

  test('ảnh chưa tải xong thì bài trông ngắn, nên chưa tính là đã đọc', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useReadingPlace({ slug: 'anh', title: 'A' }));
    const element = document.createElement('div');
    const image = element.appendChild(document.createElement('img'));
    let isLoaded = false;
    Object.defineProperty(image, 'complete', { get: () => isLoaded });
    result.current.current = element;
    vi.advanceTimersByTime(600);
    expect(finishedPosts.list()).toEqual([]);
    isLoaded = true;
    window.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(600);
    expect(finishedPosts.list()).toEqual(['anh']);
  });

  test('bộ nhớ hỏng thì coi như chưa đọc gì', () => {
    localStorage.setItem('personal-hub:finished', '{"a":1}');
    expect(finishedPosts.list()).toEqual([]);
    localStorage.setItem('personal-hub:finished', 'hỏng');
    finishedPosts.add('a');
    finishedPosts.add('a');
    expect(finishedPosts.list()).toEqual(['a']);
  });

  test('hàng vạch nói rõ phần đã đọc và phần đang mở', () => {
    finishedPosts.add(slugs[0] ?? '');
    inRouter(<SeriesBar steps={place.steps} slug="gradient-descent" />);
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      slugs.map((slug) => `/posts/${slug}`),
    );
    expect(links.map((link) => /, read$/.test(link.getAttribute('aria-label') ?? ''))).toEqual([
      true,
      false,
      false,
    ]);
    expect(links[1]?.getAttribute('aria-current')).toBe('page');
  });

  test('AC-72: nút dẫn tới phần đầu tiên chưa đọc, đọc hết thì nói đã hết', () => {
    const Page = () => <SeriesNextPart slugs={slugs} finished={useFinishedPosts('chuoi')} />;
    const showPage = () => {
      cleanup();
      inRouter(<Page />);
    };
    showPage();
    expect(screen.getByRole('link', { name: 'Start with part 1' })).toBeTruthy();
    finishedPosts.add(slugs[0] ?? '');
    showPage();
    expect(screen.getByRole('link', { name: 'Continue with part 2' }).getAttribute('href')).toBe(
      `/posts/${slugs[1]}`,
    );
    screen.getByText(`1 of ${slugs.length} read`);
    for (const slug of slugs) finishedPosts.add(slug);
    showPage();
    expect(screen.queryByRole('link')).toBeNull();
    screen.getByText(`You've read all ${slugs.length} parts.`);
    cleanup();
    inRouter(<SeriesNextPart slugs={['a']} finished={new Set(['a'])} />);
    screen.getByText("You've read this series.");
  });
});
