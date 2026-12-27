import type { AiAccount, AiService } from '@personal-hub/shared';
import { Field } from '../../components/field.tsx';
import { OptionSelect } from '../../components/option-select.tsx';
import { Panel } from '../../components/panel.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { messageOf } from '../../services/api-error.ts';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import { AI_SERVICE_TEXTS } from './ai-services.ts';
import { useAssistantModels, useSettingsChange } from './use-assistant-settings.ts';

type ModelSelectProps = { service: AiService; model: string; keyHint: string };

function ModelSelect({ service, model, keyHint }: ModelSelectProps) {
  const models = useAssistantModels(service, keyHint);
  const { mutate, isPending, error } = useSettingsChange((chosen: string) =>
    assistantSettingsApi.chooseModel(service, chosen),
  );
  return (
    <QueryState query={models}>
      {(list) => (
        <Field
          label="Model"
          hint={isPending ? 'Saving...' : AI_SERVICE_TEXTS[service].modelHint}
          error={error && messageOf(error)}
        >
          {(control) => (
            <OptionSelect
              {...control}
              value={model}
              placeholder={`${model} (not available to this key)`}
              options={list.map(({ id, name }) => ({
                value: id,
                label: name === id ? id : `${name} (${id})`,
              }))}
              onChange={(chosen) => {
                mutate(chosen);
              }}
            />
          )}
        </Field>
      )}
    </QueryState>
  );
}

type ModelPanelProps = { service: AiService; account: AiAccount };

export const ModelPanel = ({ service, account: { model, keyHint } }: ModelPanelProps) => (
  <Panel title="Model">
    {keyHint === null ? (
      <p className="text-muted-foreground">Add a key first. The models it can use show up here.</p>
    ) : (
      <ModelSelect service={service} model={model} keyHint={keyHint} />
    )}
  </Panel>
);
