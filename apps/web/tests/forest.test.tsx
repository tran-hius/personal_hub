import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ForestEnvironment } from '../src/features/forest/forest-environment.tsx';
import { sceneOf } from '../src/features/forest/scene-of.ts';
import { SCENES } from '../src/features/forest/scenes.ts';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const show = (current: Parameters<typeof ForestEnvironment>[0]['current']) => (
  <ForestEnvironment current={current} isQuiet={false} isMoving />
);

test('mỗi trang có địa điểm riêng, trang con ở cùng chỗ với trang cha', () => {
  const places = ['/', '/posts', '/projects', '/topics', '/series', '/about'];
  expect(places.map((path) => sceneOf(path, false))).toEqual([
    null,
    'posts',
    'projects',
    'topics',
    'series',
    'about',
  ]);
  expect([sceneOf('/topics/hoc-may', false), sceneOf('/posts/a', false)]).toEqual([
    'topics',
    'posts',
  ]);
  expect(sceneOf('/posts/website', true)).toBe('projects');
});

test('mọi hình được gọi trong các cảnh đều có trong kho hình', () => {
  const { container } = render(show('posts'));
  act(() => {
    vi.runAllTimers();
  });
  expect(container.querySelectorAll('[data-scene]')).toHaveLength(SCENES.length);
  const missing = [...container.querySelectorAll('use')]
    .map((use) => use.getAttribute('href')?.slice(1) ?? '')
    .filter((id) => container.querySelector(`[id="${id}"]`) === null);
  expect(missing).toEqual([]);
});

test('chuyển trang chỉ đổi cảnh đang hiện, không dựng lại', () => {
  const { container, rerender } = render(show('posts'));
  act(() => {
    vi.runAllTimers();
  });
  const active = () => container.querySelector<HTMLElement>('[data-active]');
  const posts = active();
  rerender(show('about'));
  expect(active()?.dataset.scene).toBe('about');
  expect(posts?.style.getPropertyValue('--side')).toBe('-1');
  rerender(show('posts'));
  expect(active()).toBe(posts);
  rerender(show(null));
  expect(active()).toBeNull();
});
