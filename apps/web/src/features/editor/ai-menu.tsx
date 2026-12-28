import {
  MAX_PASSAGE_LENGTH,
  MAX_POST_LENGTH,
  type RewriteInput,
  type RewriteTask,
} from '@personal-hub/shared';
import { Sparkles } from 'lucide-react';
import { useState, type RefObject } from 'react';
import { ActionMenu } from '../../components/action-menu.tsx';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu.tsx';
import type { AiNote } from './ai-notice.tsx';
import type { MarkdownInputHandle, Passage } from './markdown-input.tsx';
import { REWRITE_TASKS, RewriteDialog } from './rewrite-dialog.tsx';
import type { ArticleFields } from './article-fields.ts';
import type { ArticleForm } from './use-article-form.ts';

const PASSAGE_TASKS = ['shorten', 'simplify', 'proofread'] as const;
const POST_TASKS = ['titles', 'excerpt'] as const;

type AiMenuProps = {
  form: ArticleForm;
  inputRef: RefObject<MarkdownInputHandle | null>;
  onNote: (note: AiNote | null) => void;
};
/** `passage` là chỗ sẽ thay trong bài. Tiêu đề và mô tả thì có ô riêng. */
type Request = { input: RewriteInput; before: string; passage: Passage | null };

/** Trả về lời báo khi chưa đủ thứ để nhờ, hoặc yêu cầu đã sẵn sàng gửi. */
function prepare(
  task: RewriteTask,
  { title, excerpt, content }: ArticleFields,
  passage: Passage | null,
): Request | string {
  if (task === 'titles' || task === 'excerpt') {
    if (content.trim() === '') return 'Write something first, then ask for suggestions.';
    // Phần đầu là đủ để đặt tên cho một bài rất dài.
    const input = { task, text: content.slice(0, MAX_POST_LENGTH) };
    return { input, before: task === 'titles' ? title : excerpt, passage: null };
  }
  if (!passage || passage.text.trim() === '') return 'Select some text in the post first.';
  if (passage.text.length > MAX_PASSAGE_LENGTH)
    return 'That selection is too long. Select a shorter part and try again.';
  return { input: { task, text: passage.text }, before: passage.text, passage };
}

/** Giữ khoảng trắng ở hai đầu đoạn cũ, để đoạn mới không dính vào chữ xung quanh. */
const withSpacing = (before: string, after: string) =>
  (/^\s*/.exec(before)?.[0] ?? '') + after + (/\s*$/.exec(before)?.[0] ?? '');

/** Nhờ AI sửa đoạn đang chọn, hoặc gợi ý tiêu đề và mô tả cho cả bài. */
export function AiMenu({ form, inputRef, onNote }: AiMenuProps) {
  const [request, setRequest] = useState<Request | null>(null);
  const { fields, setField } = form;
  const start = (task: RewriteTask) => {
    const prepared = prepare(task, fields, inputRef.current?.selection() ?? null);
    onNote(typeof prepared === 'string' ? { problem: prepared } : null);
    if (typeof prepared !== 'string') setRequest(prepared);
  };
  const change = (name: 'title' | 'excerpt', after: string) => {
    onNote({ name, before: fields[name], after });
    setField(name, after);
  };
  const use = ({ input: { task }, passage }: Request, text: string) => {
    setRequest(null);
    if (task === 'titles') change('title', text);
    else if (task === 'excerpt') change('excerpt', text.replace(/\s+/g, ' ').slice(0, 300));
    else if (passage) inputRef.current?.replace(passage, withSpacing(passage.text, text));
  };
  const toItem = (task: RewriteTask) => (
    <DropdownMenuItem
      key={task}
      onSelect={() => {
        start(task);
      }}
    >
      {REWRITE_TASKS[task].title}
    </DropdownMenuItem>
  );
  return (
    <>
      <ActionMenu
        trigger={
          <Button variant="ghost" size="sm">
            <Sparkles /> AI
          </Button>
        }
      >
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Selected text
        </DropdownMenuLabel>
        {PASSAGE_TASKS.map(toItem)}
        {fields.type !== 'note' && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
              Whole post
            </DropdownMenuLabel>
            {POST_TASKS.map(toItem)}
          </>
        )}
      </ActionMenu>
      {request && (
        <RewriteDialog
          input={request.input}
          before={request.before}
          onUse={(text) => {
            use(request, text);
          }}
          onClose={() => {
            setRequest(null);
          }}
        />
      )}
    </>
  );
}
