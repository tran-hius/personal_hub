import {
  MAX_ALIASES,
  MAX_DEFINITION_LENGTH,
  MAX_TERM_LENGTH,
  type GlossaryTerm,
  type TermInput,
} from '@personal-hub/shared';
import { useRef, type FormEvent } from 'react';
import { Field } from '../../components/field.tsx';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Textarea } from '../../components/ui/textarea.tsx';
import { messageOf } from '../../services/api-error.ts';
import { useSaveTerm } from './use-glossary.ts';

const textOf = (form: FormData, field: string) => {
  const value = form.get(field);
  return typeof value === 'string' ? value.trim() : '';
};

const readForm = (form: FormData): TermInput => ({
  term: textOf(form, 'term'),
  aliases: textOf(form, 'aliases')
    .split(',')
    .map((alias) => alias.trim())
    .filter((alias) => alias !== ''),
  definition: textOf(form, 'definition'),
});

type TermFormProps = {
  /** Mục đang sửa. Bỏ trống là thêm mới. */
  entry?: GlossaryTerm;
  onSaved?: () => void;
};

/** Thêm xong thì các ô trống lại và con trỏ về ô đầu, để thêm tiếp. */
export function TermForm({ entry, onSaved }: TermFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const { mutate, isPending, error } = useSaveTerm(entry?.id);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    mutate(readForm(new FormData(event.currentTarget)), {
      onSuccess: () => {
        form.current?.reset();
        form.current?.querySelector('input')?.focus();
        onSaved?.();
      },
    });
  };
  return (
    <form ref={form} onSubmit={submit} className="grid justify-items-start gap-4">
      <div className="grid w-full gap-4 sm:grid-cols-2">
        <Field label="Term">
          {(control) => (
            <Input
              {...control}
              name="term"
              required
              maxLength={MAX_TERM_LENGTH}
              defaultValue={entry?.term}
            />
          )}
        </Field>
        <Field
          label="Other spellings"
          hint={`Up to ${MAX_ALIASES}, separated by commas. Plurals and Vietnamese names count too.`}
        >
          {(control) => (
            <Input {...control} name="aliases" defaultValue={entry?.aliases.join(', ')} />
          )}
        </Field>
      </div>
      <div className="w-full">
        <Field label="Explanation" hint="One or two plain sentences.">
          {(control) => (
            <Textarea
              {...control}
              name="definition"
              required
              rows={2}
              maxLength={MAX_DEFINITION_LENGTH}
              defaultValue={entry?.definition}
            />
          )}
        </Field>
      </div>
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Saving...' : entry ? 'Save changes' : 'Add term'}
      </Button>
    </form>
  );
}
