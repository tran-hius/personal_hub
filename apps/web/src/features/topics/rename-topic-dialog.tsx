import type { AdminTopic } from '@personal-hub/shared';
import type { FormEvent } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Field } from '../../components/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { messageOf } from '../../services/api-error.ts';
import { topicsApi } from '../../services/site-api.ts';
import { useTopicMutation } from './use-topic-mutation.ts';

type RenameTopicDialogProps = { topic: AdminTopic; onClose: () => void };

export function RenameTopicDialog({ topic, onClose }: RenameTopicDialogProps) {
  const { mutate, isPending, error } = useTopicMutation((name: string) =>
    topicsApi.rename(topic.id, name),
  );
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = event.currentTarget.querySelector('input')?.value.trim();
    if (name) mutate(name, { onSuccess: onClose });
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Rename topic"
      description="The topic URL stays the same, so shared links keep working."
    >
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Name" error={error && messageOf(error)}>
          {(control) => <Input {...control} defaultValue={topic.name} maxLength={60} required />}
        </Field>
        <ModalActions>
          <Button type="submit" disabled={isPending}>
            Rename
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
