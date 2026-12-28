import type { ArticleListItem, ArticleType } from '@personal-hub/shared';
import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { Notice } from '../../components/notice.tsx';
import { Modal } from '../../components/modal.tsx';
import { Input } from '../../components/ui/input.tsx';
import { cn } from '../../components/ui/cn.ts';
import { messageOf } from '../../services/api-error.ts';
import { useArticles } from '../articles/article-lists.ts';
import { titleOf } from '../articles/title-of.ts';
import { unsavedWork } from '../auth/unsaved-work.ts';
import { useAddIdea } from '../ideas/use-ideas.ts';
import { useCreateArticle } from '../articles/use-create-article.ts';
import { matches } from './match-command.ts';

type Command = { id: string; label: string; hint: string; run: () => void };

const PAGES = [
  { to: '/admin', label: 'Overview' },
  { to: '/admin/articles', label: 'Posts' },
  { to: '/admin/board', label: 'Board' },
  { to: '/admin/ideas', label: 'Ideas' },
  { to: '/admin/topics', label: 'Topics' },
  { to: '/admin/series', label: 'Series' },
  { to: '/admin/glossary', label: 'Glossary' },
  { to: '/admin/media', label: 'Images' },
  { to: '/admin/activity', label: 'Activity' },
  { to: '/admin/security', label: 'Security' },
  { to: '/admin/trash', label: 'Trash' },
  { to: '/admin/writer', label: 'AI writer' },
  { to: '/admin/settings', label: 'Settings' },
];
const MAX_ARTICLES = 100;
const MAX_VISIBLE = 9;
const NO_ARTICLES: ArticleListItem[] = [];

function useCommands(close: () => void) {
  const navigate = useNavigate();
  const { mutate, isPending, error } = useCreateArticle();
  const [isBlocked, setIsBlocked] = useState(false);
  const { data } = useArticles({ page: 1, pageSize: MAX_ARTICLES });
  const go = (to: string) => () => {
    close();
    void navigate(to);
  };
  const create = (type: ArticleType) => () => {
    // Tạo trước rồi mới hỏi rời trang thì bấm Ở lại sẽ để sót một bài nháp trống.
    const hasUnsaved = unsavedWork.get();
    setIsBlocked(hasUnsaved);
    if (hasUnsaved || isPending) return;
    // Đóng sau khi tạo xong, để lỗi còn chỗ hiện ra.
    mutate({ type }, { onSuccess: close });
  };
  const commands: Command[] = [
    { id: 'post', label: 'New post', hint: 'Create', run: create('post') },
    { id: 'note', label: 'New note', hint: 'Create', run: create('note') },
    { id: 'project', label: 'New project', hint: 'Create', run: create('project') },
    ...PAGES.map(({ to, label }) => ({ id: to, label, hint: 'Page', run: go(to) })),
    ...(data?.data ?? NO_ARTICLES).map((article) => ({
      id: article.id,
      label: titleOf(article),
      hint: article.status === 'published' ? 'Published' : 'Draft',
      run: go(`/admin/articles/${article.id}`),
    })),
  ];
  const problem = isBlocked ? 'Save the current post before creating a new one.' : null;
  return { commands, problem: problem ?? (error && messageOf(error)) };
}

/** Lưu chữ đang gõ thành một ý. Không rời trang, nên đang viết dở bài vẫn ghi được. */
function useIdeaCommand(typed: string, onSaved: (text: string) => void) {
  const { mutate, isPending, isSuccess, error } = useAddIdea();
  const text = typed.trim();
  const command: Command = {
    id: 'idea',
    label: `Save as an idea: ${text}`,
    hint: 'Ideas',
    run: () => {
      if (isPending) return;
      mutate(text, {
        onSuccess: () => {
          onSaved(typed);
        },
      });
    },
  };
  return {
    commands: text === '' ? [] : [command],
    problem: error && messageOf(error),
    isPending,
    isSaved: isSuccess && text === '',
  };
}

/** Gõ để mở nhanh một bài hay một trang, hoặc ghi vội một ý. Tìm trong 100 bài sửa gần nhất. */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const [typed, setTyped] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const { commands, problem } = useCommands(onClose);
  const idea = useIdeaCommand(typed, (saved) => {
    // Trong lúc đợi máy chủ, có thể đã gõ sang thứ khác.
    setTyped((current) => (current === saved ? '' : current));
  });
  const matching = commands.filter(({ label }) => matches(label, typed)).slice(0, MAX_VISIBLE);
  const found = [...matching, ...idea.commands];
  const optionId = (index: number) => `${listId}-${index}`;
  const activeId = optionId(active);
  useEffect(() => {
    document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter' && !event.repeat) found[active]?.run();
    else if (step && found.length > 0) setActive((active + step + found.length) % found.length);
    else return;
    event.preventDefault();
  };

  return (
    // Đóng giữa chừng mà lưu hỏng thì ý mất, nên đợi lưu xong đã.
    <Modal open onClose={idea.isPending ? undefined : onClose} title="Quick open">
      <Input
        role="combobox"
        aria-label="Post or page name"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={found.length > 0 ? activeId : undefined}
        placeholder="Find a post or page, or type an idea to save..."
        value={typed}
        onKeyDown={onKeyDown}
        onChange={({ target }) => {
          setTyped(target.value);
          setActive(0);
        }}
      />
      <ul id={listId} role="listbox" aria-label="Results" className="grid grid-cols-1 gap-0.5">
        {found.map(({ id, label, hint, run }, index) => (
          <li
            key={id}
            id={optionId(index)}
            role="option"
            aria-selected={index === active}
            onPointerMove={() => {
              setActive(index);
            }}
            onClick={run}
            className={cn(
              'flex min-h-10 cursor-pointer items-center gap-4 rounded-md px-3 text-sm',
              index === active && 'bg-foreground text-background',
            )}
          >
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <span className={cn('text-xs', index !== active && 'text-muted-foreground')}>
              {hint}
            </span>
          </li>
        ))}
      </ul>
      {(problem ?? idea.problem) && <Notice tone="error">{problem ?? idea.problem}</Notice>}
      {idea.isPending && <p role="status">Saving the idea...</p>}
      {idea.isSaved && <Notice>Saved to Ideas. Type another one, or press Esc to close.</Notice>}
    </Modal>
  );
}
