import { toSlug, type Reference } from '@personal-hub/shared';
import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Field } from '../../components/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { OptionSelect } from '../../components/option-select.tsx';
import { REFERENCE_TYPES, findProblems, type ReferenceProblems } from './reference-rules.ts';

const KEY_LENGTH = 40;
const TYPE_OPTIONS = Object.entries(REFERENCE_TYPES).map(([value, label]) => ({
  value: value as Reference['type'],
  label,
}));
const EMPTY: Reference = {
  key: '',
  type: 'web',
  title: '',
  authors: null,
  url: null,
  publisher: null,
  publishedDate: null,
  accessedDate: null,
  note: null,
};

type TextName = Exclude<keyof Reference, 'type' | 'key' | 'title'>;
const OPTIONAL_FIELDS: { name: TextName; label: string; hint?: string; maxLength: number }[] = [
  { name: 'url', label: 'Link', maxLength: 2000 },
  { name: 'authors', label: 'Authors', maxLength: 500 },
  { name: 'publisher', label: 'Publisher', maxLength: 200 },
  {
    name: 'publishedDate',
    label: 'Publication date',
    hint: 'For example 2026, 2026-12 or 2026-12-27.',
    maxLength: 10,
  },
  { name: 'accessedDate', label: 'Accessed on', hint: 'For example 2026-12-27.', maxLength: 10 },
  { name: 'note', label: 'Note', maxLength: 1000 },
];

type ReferenceFormProps = {
  /** `null` khi thêm nguồn mới. */
  reference: Reference | null;
  otherKeys: string[];
  /** Tên đang được trích dẫn trong bài thì không đổi được, để không làm hỏng trích dẫn. */
  isKeyLocked: boolean;
  onSave: (reference: Reference) => void;
  onClose: () => void;
};

export function ReferenceForm(props: ReferenceFormProps) {
  const { reference, otherKeys, isKeyLocked, onSave, onClose } = props;
  const [draft, setDraft] = useState(reference ?? EMPTY);
  const [problems, setProblems] = useState<ReferenceProblems>({});
  const suggestedKey = toSlug(draft.title, KEY_LENGTH);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Không để sự kiện lan lên biểu mẫu khác đang chứa hộp thoại này.
    event.stopPropagation();
    const completed = { ...draft, title: draft.title.trim(), key: draft.key || suggestedKey };
    const found = findProblems(completed, otherKeys);
    setProblems(found);
    if (Object.keys(found).length === 0) {
      onSave(completed);
      return;
    }
    const form = event.currentTarget;
    requestAnimationFrame(() => {
      form.querySelector<HTMLElement>('[aria-invalid]')?.focus();
    });
  };

  return (
    <Modal open onClose={onClose} title={reference ? 'Edit source' : 'Add source'}>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field label="Title" isRequired error={problems.title}>
          {(control) => (
            <Input
              {...control}
              value={draft.title}
              maxLength={500}
              onChange={({ target }) => {
                setDraft({ ...draft, title: target.value });
              }}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Short name"
            isRequired
            hint={
              isKeyLocked
                ? "It is cited in the post, so it can't be changed."
                : 'Used for citations.'
            }
            error={problems.key}
          >
            {(control) => (
              <Input
                {...control}
                value={draft.key}
                placeholder={suggestedKey}
                maxLength={KEY_LENGTH}
                disabled={isKeyLocked}
                onChange={({ target }) => {
                  setDraft({ ...draft, key: target.value });
                }}
              />
            )}
          </Field>
          <Field label="Type">
            {(control) => (
              <OptionSelect
                {...control}
                value={draft.type}
                options={TYPE_OPTIONS}
                onChange={(type) => {
                  setDraft({ ...draft, type });
                }}
              />
            )}
          </Field>
          {OPTIONAL_FIELDS.map(({ name, label, hint, maxLength }) => (
            <Field key={name} label={label} hint={hint} error={problems[name]}>
              {(control) => (
                <Input
                  {...control}
                  value={draft[name] ?? ''}
                  maxLength={maxLength}
                  onChange={({ target }) => {
                    setDraft({ ...draft, [name]: target.value.trimStart() || null });
                  }}
                />
              )}
            </Field>
          ))}
        </div>
        <ModalActions>
          <Button type="submit">Done</Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
