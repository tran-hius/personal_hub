import { ABOUT } from './places/about.ts';
import { POSTS } from './places/posts.ts';
import { PROJECTS } from './places/projects.ts';
import { SERIES } from './places/series.ts';
import { TOPICS } from './places/topics.ts';
import type { Scene } from './scene-kit.ts';

/** Xếp theo thứ tự trên con đường xuyên rừng, trang chủ đứng đầu. Đi tới thì cảnh lướt sang trái. */
export const SCENES: readonly Scene[] = [POSTS, PROJECTS, TOPICS, SERIES, ABOUT];
