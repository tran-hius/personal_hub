import type { AssistantDraft } from '@personal-hub/shared';
import { readingMinutes } from '@personal-hub/shared/markdown';
import { plural } from '../../components/plural.ts';
import { Button } from '../../components/ui/button.tsx';
import { cn } from '../../components/ui/cn.ts';
import { MarkdownView } from '../markdown/markdown-view.tsx';
import { assistant } from './assistant-store.ts';
import { lastDraftOf, type Answer } from './conversation.ts';
import { DraftActions } from './draft-actions.tsx';
import { useAssistant } from './use-assistant.ts';

type DraftCardProps = { answer: Answer; draft: AssistantDraft; isLocked: boolean };

/** Bản nháp trong cuộc trò chuyện. Mở rộng khung thì đọc và sửa được cả bài. */
export function DraftCard({ answer, draft, isLocked }: DraftCardProps) {
  const { isExpanded, conversation } = useAssistant();
  const isBeside = isExpanded && lastDraftOf(conversation)?.id === answer.id;
  const { title, excerpt, content, references } = draft;
  return (
    <article className="grid gap-3 rounded-xl border bg-background/50 p-4">
      <div className="grid gap-1.5">
        <h3 className="text-lg leading-snug">{title}</h3>
        <p className="text-sm text-muted-foreground">{excerpt}</p>
        <p className="text-xs text-muted-foreground">
          {readingMinutes(content)} min read, {plural(references.length, 'source')}
        </p>
      </div>
      {/* Khung mở rộng đặt bản mới nhất ở bên cạnh, kèm sẵn các nút này. */}
      <div className={cn(isBeside && 'lg:hidden')}>
        <DraftActions answer={answer} draft={draft} isLocked={isLocked}>
          {!isExpanded && (
            <Button
              variant="outline"
              size="sm"
              className="max-lg:hidden"
              onClick={() => {
                assistant.setPanel({ isExpanded: true });
              }}
            >
              Read and edit
            </Button>
          )}
        </DraftActions>
      </div>
      <details className="lg:hidden">
        <summary className="cursor-pointer text-sm text-link">Read the draft</summary>
        <div className="assistant-text pt-3">
          <MarkdownView content={content} references={references} />
        </div>
      </details>
    </article>
  );
}
