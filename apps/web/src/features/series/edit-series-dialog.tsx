import type { AdminSeries } from '@personal-hub/shared';
import type { FormEvent } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Field } from '../../components/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Textarea } from '../../components/ui/textarea.tsx';
import { messageOf } from '../../services/api-error.ts';
import { useSeriesUpdate } from './use-series.ts';

type EditSeriesDialogProps = { series: AdminSeries; onClose: () => void };

const textOf = (form: FormData, field: string) => {
  const value = form.get(field);
  return typeof value === 'string' ? value.trim() : '';
};

export function EditSeriesDialog({ series, onClose }: EditSeriesDialogProps) {
  const { mutate, isPending, error } = useSeriesUpdate(series);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = textOf(form, 'name');
    if (!name) return;
    mutate({ name, description: textOf(form, 'description') }, { onSuccess: onClose });
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Edit series"
      description="The series URL stays the same, so shared links keep working."
    >
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Name" error={error && messageOf(error)}>
          {(control) => (
            <Input {...control} name="name" defaultValue={series.name} maxLength={100} required />
          )}
        </Field>
        <Field label="About" hint="One or two sentences shown at the top of the series page.">
          {(control) => (
            <Textarea
              {...control}
              name="description"
              defaultValue={series.description}
              maxLength={300}
            />
          )}
        </Field>
        <ModalActions>
          <Button type="submit" disabled={isPending}>
            Save
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
