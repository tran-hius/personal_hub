import type { SceneName } from './scene-kit.ts';

const SCENE_BY_SECTION: Record<string, SceneName> = {
  posts: 'posts',
  notes: 'posts',
  projects: 'projects',
  topics: 'topics',
  series: 'series',
  about: 'about',
  search: 'posts',
};

/** Trang nào ở địa điểm nào. Bài thuộc loại dự án vẫn ở trong xưởng. Đi lạc thì vào rừng sâu. */
export function sceneOf(pathname: string, isProject: boolean): SceneName | null {
  const section = pathname.split('/')[1] ?? '';
  if (section === '') return null;
  return isProject ? 'projects' : (SCENE_BY_SECTION[section] ?? 'series');
}
