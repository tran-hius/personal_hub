import { useEffect, useState } from 'react';
import type { PromptBarMenu } from '../../components/react-bits/prompt-bar.tsx';
import { loadPosts, loadSkills, type Suggestion } from './suggestions.ts';

type List = { menu: PromptBarMenu; items: Suggestion[]; note: string | null };
const LOADERS: Partial<Record<PromptBarMenu, () => Promise<Suggestion[]>>> = {
  at: loadPosts,
  slash: loadSkills,
};
const EMPTY: Suggestion[] = [];

/** Tải lại mỗi lần danh sách mở ra, nên bài hay kỹ năng vừa thêm có ngay. */
export function usePromptLists() {
  const [menu, setMenu] = useState<PromptBarMenu | null>(null);
  const [list, setList] = useState<List | null>(null);
  useEffect(() => {
    const load = menu && LOADERS[menu];
    if (!load) return undefined;
    let isCurrent = true;
    const show = (items: Suggestion[], note: string | null) => {
      if (isCurrent) setList({ menu, items, note });
    };
    load().then(
      (items) => {
        show(items, null);
      },
      () => {
        show(EMPTY, "This list can't be loaded right now.");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [menu]);
  const itemsOf = (wanted: PromptBarMenu) => (list?.menu === wanted ? list.items : EMPTY);
  const isLoading = menu !== null && menu in LOADERS && list?.menu !== menu;
  return {
    posts: itemsOf('at'),
    skills: itemsOf('slash'),
    note: isLoading ? 'Loading...' : list?.menu === menu ? list.note : null,
    onMenuChange: setMenu,
  };
}
