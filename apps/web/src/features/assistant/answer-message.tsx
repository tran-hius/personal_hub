import { Check, CircleAlert, LoaderCircle, RotateCw } from 'lucide-react';
import { isHeavyMarkdown } from '@personal-hub/shared/markdown';
import { useDeferredValue } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { cn } from '../../components/ui/cn.ts';
import { ImageContext, MarkdownView } from '../markdown/markdown-view.tsx';
import { AnswerImage } from './answer-image.tsx';
import type { Answer, ToolStep } from './conversation.ts';
import { DraftCard } from './draft-card.tsx';
import { useAsk } from './use-assistant.ts';
import { Working } from './working.tsx';

const ICONS = { running: LoaderCircle, done: Check, failed: CircleAlert };

const Steps = ({ steps }: { steps: ToolStep[] }) => (
  <ul className="grid gap-1 text-xs text-muted-foreground">
    {steps.map(({ id, label, status }) => {
      const Icon = ICONS[status];
      return (
        <li key={id} className="flex items-start gap-2 wrap-anywhere">
          <Icon
            aria-hidden="true"
            className={cn(
              'mt-0.5 size-3.5 shrink-0',
              status === 'running' && 'motion-safe:animate-spin',
              status === 'done' && 'text-primary',
            )}
          />
          {label}
          {status === 'failed' && <span className="sr-only">, didn't work</span>}
        </li>
      );
    })}
  </ul>
);

/** Câu trả lời dừng giữa chừng hay bị lỗi thì nói vì sao, và cho hỏi lại nếu là câu cuối. */
function Ending({ answer, canRetry }: { answer: Answer; canRetry: boolean }) {
  const { state, problem } = answer;
  const { retry } = useAsk();
  if (state !== 'stopped' && !problem) return null;
  return (
    <>
      <p
        role={problem ? 'alert' : undefined}
        className={cn('text-sm', problem ? 'text-destructive' : 'text-muted-foreground')}
      >
        {problem?.message ?? 'Stopped.'}
      </p>
      {canRetry && (
        <Button variant="outline" size="sm" className="justify-self-start" onClick={retry}>
          <RotateCw /> Try again
        </Button>
      )}
    </>
  );
}

type AnswerMessageProps = { answer: Answer; isLast: boolean; isLocked: boolean };

export function AnswerMessage({ answer, isLast, isLocked }: AnswerMessageProps) {
  const { text, steps, draft, state } = answer;
  // Dựng lại Markdown sau mỗi mẩu chữ khá nặng, nên nhường cho việc gõ phím và cuộn trước.
  const shown = useDeferredValue(text);
  const isWaiting = state === 'running' && !steps.some(({ status }) => status === 'running');
  return (
    <div className="grid min-w-0 gap-3">
      {steps.length > 0 && <Steps steps={steps} />}
      {shown !== '' && (
        <div className="assistant-text">
          {isHeavyMarkdown(shown) ? (
            <p className="wrap-anywhere whitespace-pre-wrap">{shown}</p>
          ) : (
            <ImageContext value={AnswerImage}>
              <MarkdownView content={shown} />
            </ImageContext>
          )}
        </div>
      )}
      {draft && <DraftCard answer={answer} draft={draft} isLocked={isLocked} />}
      {isWaiting && <Working />}
      <Ending answer={answer} canRetry={isLast && !isLocked} />
    </div>
  );
}
