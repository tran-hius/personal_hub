import { cleanup, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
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
  expect(sectionTitles().slice(0, 3)).toEqual([
    'Areas of interest',
    'Recent posts',
    'Recent projects',
  ]);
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
  const site = { ...sampleSnapshot.site, slogan: '', intro: '', aboutContent: '' };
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
