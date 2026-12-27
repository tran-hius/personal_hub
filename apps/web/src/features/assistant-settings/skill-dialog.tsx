import type { CreateSkillInput, WriterSkill } from '@personal-hub/shared';
import { FileUp } from 'lucide-react';
import { useRef, useState } from 'react';
import { Field } from '../../components/field.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Textarea } from '../../components/ui/textarea.tsx';
import { messageOf } from '../../services/api-error.ts';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import { MAX_SKILL_CONTENT, parseSkillFile } from './skill-file.ts';
import { useSettingsChange } from './use-assistant-settings.ts';

const EMPTY: CreateSkillInput = { name: '', description: '', content: '' };

/** Chọn một file `SKILL.md` để điền sẵn ba ô bên dưới. */
function SkillFileButton({ onRead }: { onRead: (skill: CreateSkillInput) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        onClick={() => input.current?.click()}
      >
        <FileUp /> Import SKILL.md
      </Button>
      <input
        ref={input}
        type="file"
        accept=".md,.markdown,text/markdown"
        aria-label="SKILL.md file"
        className="hidden"
        onChange={({ target }) => {
          const [file] = target.files ?? [];
          // Chọn lại đúng file đó lần nữa vẫn phải đọc lại.
          target.value = '';
          void file?.text().then((text) => {
            onRead(parseSkillFile(text, file.name));
          });
        }}
      />
    </>
  );
}

type SkillFieldsProps = {
  fields: CreateSkillInput;
  onChange: (change: Partial<CreateSkillInput>) => void;
};

const SkillFields = ({ fields, onChange }: SkillFieldsProps) => (
  <>
    <Field label="Name">
      {(control) => (
        <Input
          {...control}
          required
          maxLength={64}
          value={fields.name}
          onChange={({ target }) => {
            onChange({ name: target.value });
          }}
        />
      )}
    </Field>
    <Field
      label="When to use it"
      hint="The writer reads this line to decide whether to open the skill."
    >
      {(control) => (
        <Textarea
          {...control}
          required
          maxLength={1024}
          value={fields.description}
          onChange={({ target }) => {
            onChange({ description: target.value });
          }}
        />
      )}
    </Field>
    <Field label="Instructions" hint="Plain text or Markdown: tone, structure, steps, examples.">
      {(control) => (
        <Textarea
          {...control}
          required
          className="max-h-[40dvh] min-h-48 font-mono"
          value={fields.content}
          onChange={({ target }) => {
            onChange({ content: target.value });
          }}
        />
      )}
    </Field>
  </>
);

type SkillDialogProps = { skill: WriterSkill | null; onClose: () => void };

/** Thêm một kỹ năng, hoặc sửa `skill`. */
export function SkillDialog({ skill, onClose }: SkillDialogProps) {
  const [fields, setFields] = useState<CreateSkillInput>(
    skill ? { name: skill.name, description: skill.description, content: skill.content } : EMPTY,
  );
  const { mutate, isPending, error } = useSettingsChange((input: CreateSkillInput) =>
    skill
      ? assistantSettingsApi.updateSkill(skill.id, input)
      : assistantSettingsApi.createSkill(input),
  );
  const isTooLong = fields.content.length > MAX_SKILL_CONTENT;
  const problem = isTooLong
    ? `The instructions are too long. The limit is ${MAX_SKILL_CONTENT.toLocaleString('en')} characters.`
    : error && messageOf(error);
  return (
    <Modal
      open
      isWide
      onClose={onClose}
      title={skill ? 'Edit skill' : 'Add a skill'}
      description="A skill is a writing guide. It shapes how the writer works, and never lets it save, publish or run anything."
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isTooLong) mutate(fields, { onSuccess: onClose });
        }}
      >
        {!skill && <SkillFileButton onRead={setFields} />}
        <SkillFields
          fields={fields}
          onChange={(change) => {
            setFields({ ...fields, ...change });
          }}
        />
        {problem && <Notice tone="error">{problem}</Notice>}
        <ModalActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending || isTooLong}>
            {skill ? 'Save skill' : 'Add skill'}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
