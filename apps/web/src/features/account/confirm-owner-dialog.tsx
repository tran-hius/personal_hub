import type { ConfirmOwnerInput } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Button } from '../../components/ui/button.tsx';
import { NO_PROOF, OwnerFields } from './owner-fields.tsx';
import { useCodeSources } from './use-two-factor.ts';

type ConfirmOwnerDialogProps<T> = {
  title: string;
  description: string;
  action: string;
  isDangerous?: boolean;
  run: (proof: ConfirmOwnerInput) => Promise<T>;
  onDone: (result: T) => void;
  onClose: () => void;
};

/** Hộp thoại chung cho các việc của 2 lớp cần nhập lại mật khẩu và mã. */
export function ConfirmOwnerDialog<T>(props: ConfirmOwnerDialogProps<T>) {
  const { title, description, action, isDangerous = false, run, onDone, onClose } = props;
  const [proof, setProof] = useState(NO_PROOF);
  const sources = useCodeSources();
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => run(proof),
    onSuccess: onDone,
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isPending) mutate();
  };
  return (
    <Modal
      open
      title={title}
      description={<p>{description}</p>}
      onClose={isPending ? undefined : onClose}
    >
      <form onSubmit={submit} className="grid gap-4">
        <OwnerFields proof={proof} onChange={setProof} error={error} sources={sources} />
        <ModalActions>
          <Button variant="outline" disabled={isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={isDangerous ? 'destructive' : 'default'}
            disabled={isPending}
          >
            {isPending ? 'Checking...' : action}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
