import type { WriterSkill } from '@personal-hub/shared';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { Panel } from '../../components/panel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import { SkillDialog } from './skill-dialog.tsx';
import { SkillRow } from './skill-row.tsx';
import { useSettingsChange } from './use-assistant-settings.ts';

function DeleteDialog({ skill, onClose }: { skill: WriterSkill; onClose: () => void }) {
  const { mutate, isPending, error } = useSettingsChange(assistantSettingsApi.deleteSkill);
  return (
    <ConfirmDialog
      open
      title={`Delete "${skill.name}"?`}
      description="This can't be undone. To stop using it for a while, turn it off instead."
      confirmLabel="Delete skill"
      isPending={isPending}
      error={error}
      onConfirm={() => {
        mutate(skill.id, { onSuccess: onClose });
      }}
      onClose={onClose}
    />
  );
}

type OpenDialog = { type: 'add' } | { type: 'edit' | 'delete'; skill: WriterSkill } | null;

type SkillsPanelProps = { skills: WriterSkill[]; isFull: boolean };

/** Các kỹ năng chủ trang tự thêm: bật tắt, sửa, xóa. */
export function SkillsPanel({ skills, isFull }: SkillsPanelProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const close = () => {
    setDialog(null);
  };
  return (
    <Panel
      title="Your skills"
      action={
        <Button
          size="sm"
          disabled={isFull}
          onClick={() => {
            setDialog({ type: 'add' });
          }}
        >
          <Plus /> Add skill
        </Button>
      }
    >
      {skills.length === 0 ? (
        <p className="text-muted-foreground">
          No skills of your own yet. Add a guide for your tone, a post outline you like, or a
          SKILL.md file from someone you trust.
        </p>
      ) : (
        <ul>
          {skills.map((skill) => (
            <SkillRow key={skill.id} skill={skill}>
              <Button
                variant="ghost"
                aria-label={`Edit "${skill.name}"`}
                className="size-9 p-0"
                onClick={() => {
                  setDialog({ type: 'edit', skill });
                }}
              >
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                aria-label={`Delete "${skill.name}"`}
                className="size-9 p-0"
                onClick={() => {
                  setDialog({ type: 'delete', skill });
                }}
              >
                <Trash2 />
              </Button>
            </SkillRow>
          ))}
        </ul>
      )}
      {dialog?.type === 'add' && <SkillDialog skill={null} onClose={close} />}
      {dialog?.type === 'edit' && <SkillDialog skill={dialog.skill} onClose={close} />}
      {dialog?.type === 'delete' && <DeleteDialog skill={dialog.skill} onClose={close} />}
    </Panel>
  );
}
