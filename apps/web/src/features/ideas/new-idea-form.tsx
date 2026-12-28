import { MAX_IDEA_LENGTH } from '@personal-hub/shared';
import { useState, type FormEvent } from 'react';
import { Field } from '../../components/field.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Textarea } from '../../components/ui/textarea.tsx';
import { messageOf } from '../../services/api-error.ts';
import { useAddIdea } from './use-ideas.ts';

/** Ghi xong thì ô nhập trống và vẫn sẵn sàng để ghi ý tiếp theo. */
export function NewIdeaForm() {
  const [text, setText] = useState('');
  const { mutate, isPending, error } = useAddIdea();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isPending || text.trim() === '') return;
    mutate(text, {
      onSuccess: () => {
        // Trong lúc đợi máy chủ, có thể đã gõ sang ý khác.
        setText((current) => (current === text ? '' : current));
      },
    });
  };
  return (
    <form onSubmit={submit} className="grid justify-items-start gap-3">
      <div className="w-full">
        <Field
          label="New idea"
          hint="From any admin page, you can also press Ctrl+K, type, and save."
          error={error && messageOf(error)}
        >
          {(control) => (
            <Textarea
              {...control}
              rows={2}
              maxLength={MAX_IDEA_LENGTH}
              value={text}
              onChange={({ target }) => {
                setText(target.value);
              }}
            />
          )}
        </Field>
      </div>
      <Button type="submit" disabled={isPending || text.trim() === ''}>
        {isPending ? 'Saving...' : 'Save idea'}
      </Button>
    </form>
  );
}
