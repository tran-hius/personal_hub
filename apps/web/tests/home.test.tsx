import { cleanup, render, renderHook, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { readingPlace } from '../src/features/reading/reading-place.ts';
import { useReadingPlace } from '../src/features/reading/use-reading-place.ts';
import { homeOf } from '../src/features/site/site-data.server.ts';
import HomePage from '../src/pages/public/home.tsx';
import { sampleSnapshot } from './support/snapshot.ts';

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.unstubAllGlobals();
});

async function openHome(snapshot = sampleSnapshot) {
  const router = createMemoryRouter([
    {
      path: '/',
      element: <HomePage />,
      loader: () => homeOf(snapshot),
      HydrateFallback: () => null,
    },
  ]);
  render(<RouterProvider router={router} />);
  return (await screen.findByRole('heading', { level: 1 })).textContent;
}
const sectionTitles = () =>
  screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent);

test('mở đầu bằng slogan và lời giới thiệu, rồi tới bài viết và dự án gần đây', async () => {
  expect(await openHome()).toBe('Học bằng cách làm');
  expect(screen.getByText('Mình đang học AI.')).toBeTruthy();
  expect(sectionTitles()).toEqual([
    'Areas of interest',
    'Featured',
    'Recent posts',
    'Notes',
    'Recent projects',
    'Read in series',
    'Explore by topic',
    'Now learning',
    'There is still plenty of sky to fill.',
  ]);
  expect(screen.getByText('Updated 20 Dec 2026')).toBeTruthy();
  expect(screen.getByText('Creative Work').tagName).toBe('LI');
});

test('bài gần đây chỉ có chữ, tiêu đề và Read more cùng dẫn tới bài', async () => {
  await openHome();
  const section = within(
    screen.getByRole('heading', { name: 'Recent posts' }).closest('section') as HTMLElement,
  );
  const [title] = section.getAllByRole('heading', { level: 3 });
  const link = within(title as HTMLElement).getByRole('link');
  const more = section.getByRole('link', { name: `Read more: ${link.textContent}` });
  expect(more.getAttribute('href')).toBe(link.getAttribute('href'));
  expect(section.queryByRole('img')).toBeNull();
  expect(section.getByRole('link', { name: 'View all posts' }).getAttribute('href')).toBe('/posts');
});

test('chưa có bài và chưa viết slogan thì trang vẫn có tiêu đề và nói rõ là chưa có bài', async () => {
  const site = {
    ...sampleSnapshot.site,
    slogan: '',
    intro: '',
    aboutContent: '',
    nowLearning: '',
    nowLearningAt: null,
  };
  const empty = { ...sampleSnapshot, site, articles: [], topics: [], series: [] };
  expect(await openHome(empty)).toBe('HieuTran.in');
  expect(sectionTitles()).toEqual([
    'Areas of interest',
    'Recent posts',
    'There is still plenty of sky to fill.',
  ]);
  expect(screen.getByText(/No posts yet/)).toBeTruthy();
  // Trang giới thiệu còn trống vẫn có nút, vì menu cũng luôn có mục này.
  expect(screen.getByRole('link', { name: 'About me' })).toBeTruthy();
});

test('chỉ có một bài và bài đó được ghim thì không nói là chưa có bài', async () => {
  const [pinned] = sampleSnapshot.articles;
  if (!pinned) throw new Error('thiếu bài mẫu');
  await openHome({ ...sampleSnapshot, articles: [pinned], series: [] });
  expect(sectionTitles()).toContain('Featured');
  expect(sectionTitles()).not.toContain('Recent posts');
});

describe('đọc tiếp', () => {
  const read = (percent: number, at = Date.now()) => {
    readingPlace.save({ slug: 'a', title: 'Bài đang đọc', percent }, at);
  };
  const link = () => screen.queryByRole('link', { name: /Bài đang đọc/ });
  beforeEach(() => {
    localStorage.clear();
  });

  test('AC-62: đọc dở thì có link, đọc hết thì link biến mất', async () => {
    read(40);
    await openHome();
    const shown = await screen.findByRole('link', { name: /Bài đang đọc/ });
    expect(shown.getAttribute('href')).toBe('/posts/a');
    expect(shown.textContent).toContain('40% read');
    cleanup();
    read(95);
    await openHome();
    expect(link()).toBeNull();
  });

  test('mới mở ra thì chưa tính, và không xóa bài đang đọc dở khác', async () => {
    read(40);
    readingPlace.save({ slug: 'b', title: 'Bài khác', percent: 2 });
    readingPlace.save({ slug: 'c', title: 'Bài đọc hết', percent: 100 });
    await openHome();
    await screen.findByRole('link', { name: /Bài đang đọc/ });
  });

  test('quá 30 ngày, hoặc trong bộ nhớ là chữ rác, thì không hiện gì', async () => {
    read(40, Date.now() - 31 * 24 * 60 * 60_000);
    await openHome();
    expect(link()).toBeNull();
    cleanup();
    localStorage.setItem('personal-hub:reading', '{"slug":1}');
    await openHome();
    expect(sectionTitles()).toContain('Recent posts');
  });

  test('đọc hết rồi cuộn ngược lên đầu thì bài đó không quay lại', () => {
    vi.useFakeTimers();
    const element = document.createElement('div');
    const { result } = renderHook(() => useReadingPlace({ slug: 'a', title: 'A' }));
    result.current.current = element;
    const scrollTo = (share: number) => {
      const height = window.innerHeight + 1000;
      element.getBoundingClientRect = () => ({ top: -1000 * share, height }) as DOMRect;
      window.dispatchEvent(new Event('scroll'));
      vi.advanceTimersByTime(1000);
      return readingPlace.find()?.percent ?? null;
    };
    expect([0.4, 0.95, 0.4].map(scrollTo)).toEqual([40, null, null]);
  });
});
