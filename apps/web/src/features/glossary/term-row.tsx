import type { GlossaryTerm } from '@personal-hub/shared';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { Modal } from '../../components/modal.tsx';
import { Button } from '../../components/ui/button.tsx';
import { TermForm } from './term-form.tsx';
import { useRemoveTerm } from './use-glossary.ts';

type DialogProps = { entry: GlossaryTerm; onClose: () => void };

function DeleteTermDialog({ entry, onClose }: DialogProps) {
  const { mutate, isPending, error } = useRemoveTerm();
  return (
    <ConfirmDialog
      open
      title={`Delete "${entry.term}"?`}
      description={<p>Your posts stay the same. They just stop explaining this term.</p>}
      confirmLabel="Delete term"
      isPending={isPending}
      error={error}
      onConfirm={() => {
        mutate(entry.id, { onSuccess: onClose });
      }}
      onClose={onClose}
    />
  );
}

export function TermRow({ entry }: { entry: GlossaryTerm }) {
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);
  const close = () => {
    setDialog(null);
  };
  const { term, aliases, definition } = entry;
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b py-4 last:border-b-0 last:pb-0">
      <div className="grid min-w-0 flex-1 basis-72 gap-1">
        <p className="wrap-anywhere">
          <strong>{term}</strong>
          {aliases.length > 0 && (
            <span className="text-sm text-muted-foreground"> also {aliases.join(', ')}</span>
          )}
        </p>
        <p className="wrap-anywhere text-muted-foreground">{definition}</p>
      </div>
      <div className="flex">
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Edit ${term}`}
          onClick={() => {
            setDialog('edit');
          }}
        >
          Edit
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Delete ${term}`}
          onClick={() => {
            setDialog('delete');
          }}
        >
          Delete
        </Button>
      </div>
      {dialog === 'edit' && (
        <Modal open title="Edit term" onClose={close}>
          <TermForm entry={entry} onSaved={close} />
        </Modal>
      )}
      {dialog === 'delete' && <DeleteTermDialog entry={entry} onClose={close} />}
    </li>
  );
}
