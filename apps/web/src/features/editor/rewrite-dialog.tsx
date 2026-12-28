import type { RewriteInput, RewriteTask } from '@personal-hub/shared';
import { useState, type ReactNode } from 'react';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { cleanReply, lostMarks, titlesIn } from './read-reply.ts';
import { useRewrite } from './use-rewrite.ts';

type TaskTexts = { title: string; action: string };
export const REWRITE_TASKS: Record<RewriteTask, TaskTexts> = {
  shorten: { title: 'Make it shorter', action: 'Replace' },
  simplify: { title: 'Explain it more simply', action: 'Replace' },
  proofread: { title: 'Fix spelling and grammar', action: 'Replace' },
  titles: { title: 'Suggest titles', action: 'Use this title' },
  excerpt: { title: 'Suggest an excerpt', action: 'Use this excerpt' },
};

type SideProps = { label: string; children: ReactNode };

const Side = ({ label, children }: SideProps) => (
  <section aria-label={label} className="grid min-w-0 content-start gap-2">
    <h3 className="font-sans text-sm text-muted-foreground">{label}</h3>
    <div
      tabIndex={0}
      className="max-h-[45dvh] min-h-24 overflow-y-auto rounded-md border bg-background p-3 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap"
    >
      {children}
    </div>
  </section>
);

type TitleChoiceProps = { titles: string[]; chosen: string; onChoose: (title: string) => void };

const TitleChoice = ({ titles, chosen, onChoose }: TitleChoiceProps) => (
  <fieldset className="grid gap-1">
    <legend className="mb-2 text-sm text-muted-foreground">
      Pick one, then edit it if you like.
    </legend>
    {titles.map((title) => (
      <label key={title} className="flex min-h-10 cursor-pointer items-center gap-3">
        <input
          type="radio"
          name="title"
          className="size-4 shrink-0 accent-foreground"
          checked={title === chosen}
          onChange={() => {
            onChoose(title);
          }}
        />
        <span className="wrap-anywhere">{title}</span>
      </label>
    ))}
  </fieldset>
);

/** Cảnh báo khi bản mới làm mất nguồn, link hay ảnh. */
function LostMarks({ before, after }: { before: string; after: string }) {
  const marks = lostMarks(before, after);
  if (marks.length === 0) return null;
  return (
    <Notice tone="error">
      The new version leaves out {marks.join(', ')}. Add it back after replacing, or try again.
    </Notice>
  );
}

type SuggestionProps = Omit<TitleChoiceProps, 'titles'> & {
  task: RewriteTask;
  before: string;
  text: string;
  isDone: boolean;
};

/** Bản cũ luôn hiện cùng. Tiêu đề thì chọn một dòng, còn lại thì so hai bản cạnh nhau. */
function Suggestion({ task, before, text, isDone, ...choice }: SuggestionProps) {
  if (task === 'titles')
    return (
      <>
        {before !== '' && (
          <p className="text-sm text-muted-foreground">
            Now: <span className="text-foreground wrap-anywhere">{before}</span>
          </p>
        )}
        {isDone && <TitleChoice titles={titlesIn(text)} {...choice} />}
      </>
    );
  const after = cleanReply(text);
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <Side label="Now">{before}</Side>
        <Side label="Suggestion">{after}</Side>
      </div>
      {isDone && <LostMarks before={before} after={after} />}
    </>
  );
}

type RewriteDialogProps = {
  input: RewriteInput;
  /** Chữ đang có ở chỗ sắp thay. */
  before: string;
  onUse: (text: string) => void;
  onClose: () => void;
};

/** Bản AI viết, đứng cạnh bản cũ. Không tự thay gì cho tới khi chủ trang bấm. */
export function RewriteDialog({ input, before, onUse, onClose }: RewriteDialogProps) {
  const { text, isDone, problem, askAgain } = useRewrite(input);
  const [chosen, setChosen] = useState('');
  const { title, action } = REWRITE_TASKS[input.task];
  const isRunning = !isDone && problem === null;
  // Hỏi lại thì các tiêu đề cũ không còn trong danh sách nữa.
  const pickedTitle = titlesIn(text).includes(chosen) ? chosen : '';
  const result = input.task === 'titles' ? pickedTitle : cleanReply(text);
  return (
    <Modal open isWide={input.task !== 'titles'} title={title} onClose={onClose}>
      <Suggestion
        task={input.task}
        before={before}
        text={text}
        isDone={isDone}
        chosen={chosen}
        onChoose={setChosen}
      />
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {isRunning && 'Writing...'}
      </p>
      {problem !== null && <Notice tone="error">{problem}</Notice>}
      <ModalActions>
        <Button variant="ghost" disabled={isRunning} onClick={askAgain}>
          Try again
        </Button>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!isDone || result === ''}
          onClick={() => {
            onUse(result);
          }}
        >
          {action}
        </Button>
      </ModalActions>
    </Modal>
  );
}
