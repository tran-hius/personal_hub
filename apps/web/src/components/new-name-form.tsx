import type { FormEvent } from 'react';
import { messageOf } from '../services/api-error.ts';
import { Button } from './ui/button.tsx';
import { Field } from './field.tsx';
import { Input } from './ui/input.tsx';

type NewNameFormProps = {
  label: string;
  maxLength: number;
  /** Kết quả của `useMutation` tạo mới bằng một cái tên. */
  creation: {
    mutate: (name: string, options: { onSuccess: () => void }) => void;
    isPending: boolean;
    error: unknown;
  };
};

/** Tạo nhanh một thứ chỉ cần tên. Tạo xong thì ô nhập trống và vẫn sẵn sàng để gõ tiếp. */
export function NewNameForm({ label, maxLength, creation }: NewNameFormProps) {
  const { mutate, isPending, error } = creation;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.querySelector('input');
    const name = input?.value.trim();
    if (!name) return;
    mutate(name, {
      onSuccess: () => {
        form.reset();
        input?.focus();
      },
    });
  };
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
      <Field label={label} error={error ? messageOf(error) : null}>
        {(control) => <Input {...control} maxLength={maxLength} required />}
      </Field>
      <Button type="submit" variant="outline" disabled={isPending} className="sm:mt-7">
        Add
      </Button>
    </form>
  );
}
