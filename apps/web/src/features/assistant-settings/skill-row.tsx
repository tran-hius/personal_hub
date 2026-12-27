import type { WriterSkill } from '@personal-hub/shared';
import type { ReactNode } from 'react';
import { Notice } from '../../components/notice.tsx';
import { messageOf } from '../../services/api-error.ts';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import { useSettingsChange } from './use-assistant-settings.ts';

type SwitchProps = {
  label: string;
  isOn: boolean;
  isBusy: boolean;
  onChange: (isOn: boolean) => void;
};

export const Switch = ({ label, isOn, isBusy, onChange }: SwitchProps) => (
  <input
    type="checkbox"
    role="switch"
    aria-label={label}
    checked={isOn}
    disabled={isBusy}
    onChange={({ target }) => {
      onChange(target.checked);
    }}
    className="skill-switch mt-1"
  />
);

type SkillRowProps = {
  skill: WriterSkill;
  /** Tên để hiện, khi khác với tên đầy đủ. */
  title?: string;
  /** Các nút ở cuối dòng. */
  children?: ReactNode;
};

/** Một kỹ năng và nút bật tắt của nó. */
export function SkillRow({ skill, title = skill.name, children }: SkillRowProps) {
  const { mutate, isPending, error } = useSettingsChange((isEnabled: boolean) =>
    assistantSettingsApi.updateSkill(skill.id, { isEnabled }),
  );
  return (
    <li className="grid gap-2 border-t py-4 first:border-t-0 first:pt-0">
      <div className="flex items-start gap-3">
        <Switch
          label={`Use "${title}"`}
          isOn={skill.isEnabled}
          isBusy={isPending}
          onChange={mutate}
        />
        <div className="mr-auto grid min-w-0 gap-1">
          <h3 className="text-lg wrap-anywhere">{title}</h3>
          <p className="line-clamp-2 text-sm wrap-anywhere text-muted-foreground">
            {skill.description}
          </p>
        </div>
        {children}
      </div>
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
    </li>
  );
}
