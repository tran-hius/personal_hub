import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import type { ArticleForm } from './use-article-form.ts';

/** Lời nhắc khi chưa nhờ được, hoặc ô vừa được thay cùng chữ cũ của nó. */
export type AiNote =
  { problem: string } | { name: 'title' | 'excerpt'; before: string; after: string };
const CHANGED = { title: 'Title changed.', excerpt: 'Excerpt changed.' };

type AiNoticeProps = { note: AiNote; form: ArticleForm };

/** Ctrl+Z không lấy lại được tiêu đề và mô tả vì chữ được thay từ code, nên có nút Undo riêng. */
export function AiNotice({ note, form: { fields, setField } }: AiNoticeProps) {
  if ('problem' in note) return <Notice tone="error">{note.problem}</Notice>;
  const { name, before, after } = note;
  // Đã sửa tiếp bằng tay thì Undo sẽ làm mất phần vừa sửa.
  if (fields[name] !== after) return null;
  return (
    <Notice className="flex flex-wrap items-center gap-3">
      {CHANGED[name]}
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setField(name, before);
        }}
      >
        Undo
      </Button>
    </Notice>
  );
}
