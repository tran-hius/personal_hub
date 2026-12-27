import type { AssistantSettings, WriterPlugin, WriterSkill } from '@personal-hub/shared';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { formatDateTime } from '../../components/format-date.ts';
import { Notice } from '../../components/notice.tsx';
import { Panel } from '../../components/panel.tsx';
import { plural } from '../../components/plural.ts';
import { Button } from '../../components/ui/button.tsx';
import { messageOf } from '../../services/api-error.ts';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import { PluginDialog } from './plugin-dialog.tsx';
import { SkillRow, Switch } from './skill-row.tsx';
import { useSettingsChange } from './use-assistant-settings.ts';

function factsOf({ version, installedAt }: WriterPlugin, skills: WriterSkill[]): string {
  const on = skills.filter(({ isEnabled }) => isEnabled).length;
  const parts = [
    `${on} of ${plural(skills.length, 'skill')} on`,
    `added ${formatDateTime(installedAt)}`,
  ];
  return [...(version ? [`Version ${version}`] : []), ...parts].join(', ');
}

type PluginRowProps = { plugin: WriterPlugin; skills: WriterSkill[]; onRemove: () => void };

function PluginRow({ plugin, skills, onRemove }: PluginRowProps) {
  const { name, description } = plugin;
  const { mutate, isPending, error } = useSettingsChange((isEnabled: boolean) =>
    assistantSettingsApi.updatePlugin(name, isEnabled),
  );
  return (
    <li className="grid gap-3 border-t py-4 first:border-t-0 first:pt-0">
      <div className="flex items-start gap-3">
        <Switch
          label={`Use the plugin "${name}"`}
          isOn={skills.some(({ isEnabled }) => isEnabled)}
          isBusy={isPending}
          onChange={mutate}
        />
        <div className="mr-auto grid min-w-0 gap-1">
          <h3 className="text-lg wrap-anywhere">{name}</h3>
          <p className="text-sm text-muted-foreground">{factsOf(plugin, skills)}</p>
          {description && <p className="line-clamp-2 text-sm wrap-anywhere">{description}</p>}
        </div>
        <Button
          variant="ghost"
          aria-label={`Remove the plugin "${name}"`}
          className="size-9 p-0"
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      </div>
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      <details className="ml-12">
        <summary className="cursor-pointer text-sm text-link">Skills in this plugin</summary>
        <ul className="mt-4">
          {skills.map((skill) => (
            <SkillRow key={skill.id} skill={skill} title={skill.name.slice(name.length + 1)} />
          ))}
        </ul>
      </details>
    </li>
  );
}

function RemoveDialog({ name, onClose }: { name: string; onClose: () => void }) {
  const { mutate, isPending, error } = useSettingsChange(assistantSettingsApi.deletePlugin);
  return (
    <ConfirmDialog
      open
      title={`Remove "${name}"?`}
      description="All of its skills go with it. The folder on your computer is not touched, so you can add it again later."
      confirmLabel="Remove plugin"
      isPending={isPending}
      error={error}
      onConfirm={() => {
        mutate(name, { onSuccess: onClose });
      }}
      onClose={onClose}
    />
  );
}

type PluginsPanelProps = Pick<AssistantSettings, 'plugins' | 'skills'>;

/** Các plugin đã thêm: có gì bên trong, đang bật bao nhiêu, bật tắt và gỡ. */
export function PluginsPanel({ plugins, skills }: PluginsPanelProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  return (
    <Panel
      title="Plugins"
      action={
        <Button
          size="sm"
          onClick={() => {
            setIsAdding(true);
          }}
        >
          <Plus /> Add plugin
        </Button>
      }
    >
      {plugins.length === 0 ? (
        <p className="text-muted-foreground">
          No plugins yet. A plugin brings several skills at once, from a folder on your computer.
        </p>
      ) : (
        <ul>
          {plugins.map((plugin) => (
            <PluginRow
              key={plugin.name}
              plugin={plugin}
              skills={skills.filter((skill) => skill.plugin === plugin.name)}
              onRemove={() => {
                setRemoving(plugin.name);
              }}
            />
          ))}
        </ul>
      )}
      {isAdding && (
        <PluginDialog
          plugins={plugins}
          onClose={() => {
            setIsAdding(false);
          }}
        />
      )}
      {removing !== null && (
        <RemoveDialog
          name={removing}
          onClose={() => {
            setRemoving(null);
          }}
        />
      )}
    </Panel>
  );
}
