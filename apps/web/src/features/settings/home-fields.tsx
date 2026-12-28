import { Panel } from '../../components/panel.tsx';
import { Field } from '../../components/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Textarea } from '../../components/ui/textarea.tsx';
import type { SettingsFields } from './use-settings-form.ts';

type HomeFieldsProps = Pick<SettingsFields, 'slogan' | 'intro' | 'nowLearning'> & {
  onChange: (change: Partial<SettingsFields>) => void;
};

/** Phần chữ chủ trang tự viết trên trang chủ. */
export const HomeFields = ({ slogan, intro, nowLearning, onChange }: HomeFieldsProps) => (
  <Panel title="Home page">
    <div className="grid max-w-2xl gap-5">
      <Field
        label="Slogan"
        hint="Up to 120 characters. If empty, the home page shows the site name."
      >
        {(control) => (
          <Input
            {...control}
            value={slogan}
            maxLength={120}
            onChange={({ target }) => {
              onChange({ slogan: target.value });
            }}
          />
        )}
      </Field>
      <Field label="Short intro" hint="Up to 500 characters, shown right under the slogan.">
        {(control) => (
          <Textarea
            {...control}
            rows={3}
            value={intro}
            maxLength={500}
            onChange={({ target }) => {
              onChange({ intro: target.value });
            }}
          />
        )}
      </Field>
      <Field
        label="Now learning"
        hint="Up to 500 characters, shown with the date you last changed it. Leave it empty to hide this part."
      >
        {(control) => (
          <Textarea
            {...control}
            rows={3}
            value={nowLearning}
            maxLength={500}
            onChange={({ target }) => {
              onChange({ nowLearning: target.value });
            }}
          />
        )}
      </Field>
    </div>
  </Panel>
);
