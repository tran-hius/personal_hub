import type { Idea } from '@personal-hub/shared';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { formatDateTime } from '../../components/format-date.ts';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { messageOf } from '../../services/api-error.ts';
import { useDraftFromIdea, useRemoveIdea } from './use-ideas.ts';

type DeleteIdeaDialogProps = { idea: Idea; onClose: () => void };

function DeleteIdeaDialog({ idea, onClose }: DeleteIdeaDialogProps) {
  const { mutate, isPending, error } = useRemoveIdea();
  return (
    <ConfirmDialog
      open
      title="Delete this idea?"
      description={<p>Ideas don't go to the trash, so this can't be undone.</p>}
      confirmLabel="Delete idea"
      isPending={isPending}
      error={error}
      onConfirm={() => {
        mutate(idea.id, { onSuccess: onClose });
      }}
      onClose={onClose}
    />
  );
}

export function IdeaRow({ idea }: { idea: Idea }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { mutate, isPending, error } = useDraftFromIdea();
  const textId = `idea-${idea.id}`;
  return (
    <li className="grid gap-3 border-b py-4 last:border-b-0 last:pb-0">
      <p id={textId} className="wrap-anywhere whitespace-pre-line">
        {idea.text}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <time dateTime={idea.createdAt} className="mr-auto text-sm text-muted-foreground">
          {formatDateTime(idea.createdAt)}
        </time>
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          aria-describedby={textId}
          onClick={() => {
            mutate(idea.id);
          }}
        >
          {isPending ? 'Creating...' : 'Turn into a draft'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={isPending}
          aria-describedby={textId}
          onClick={() => {
            setIsDeleting(true);
          }}
        >
          Delete
        </Button>
      </div>
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      {isDeleting && (
        <DeleteIdeaDialog
          idea={idea}
          onClose={() => {
            setIsDeleting(false);
          }}
        />
      )}
    </li>
  );
}
