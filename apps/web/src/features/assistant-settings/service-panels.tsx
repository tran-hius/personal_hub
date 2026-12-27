import { AI_SERVICES, type AiService, type AssistantSettings } from '@personal-hub/shared';
import { useIsMutating } from '@tanstack/react-query';
import { useState } from 'react';
import { Notice } from '../../components/notice.tsx';
import { Panel } from '../../components/panel.tsx';
import { messageOf } from '../../services/api-error.ts';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import { AI_SERVICE_TEXTS } from './ai-services.ts';
import { KeyPanel } from './key-panel.tsx';
import { ModelPanel } from './model-panel.tsx';
import { useSettingsChange } from './use-assistant-settings.ts';

type ServiceChoiceProps = {
  isDisabled: boolean;
  service: AiService;
  isSelected: boolean;
  isInUse: boolean;
  onSelect: () => void;
};

const ServiceChoice = ({
  service,
  isDisabled,
  isSelected,
  isInUse,
  onSelect,
}: ServiceChoiceProps) => (
  <label className="flex cursor-pointer items-start gap-3 rounded-md border p-3 has-checked:border-primary has-checked:bg-secondary">
    <input
      type="radio"
      name="ai-service"
      checked={isSelected}
      disabled={isDisabled}
      onChange={onSelect}
      className="mt-1 size-4 accent-primary"
    />
    <img src={AI_SERVICE_TEXTS[service].icon} alt="" className="size-9 shrink-0 object-contain" />
    <span className="grid gap-0.5">
      <span className="font-medium">
        {AI_SERVICE_TEXTS[service].name}
        {isInUse && <span className="font-normal text-muted-foreground"> (in use)</span>}
      </span>
      <span className="text-sm text-muted-foreground">{AI_SERVICE_TEXTS[service].cost}</span>
    </span>
  </label>
);

/**
 * Dịch vụ AI, khóa và model của nó. Chọn một dịch vụ chưa có khóa thì mới chỉ mở chỗ nhập khóa,
 * trợ lý vẫn dùng dịch vụ cũ cho tới khi khóa mới được lưu.
 */
export function ServicePanels({ settings }: { settings: AssistantSettings }) {
  const { service: used, accounts } = settings;
  const [service, setService] = useState(used);
  const { mutate, error } = useSettingsChange(assistantSettingsApi.chooseService);
  // Đang thử một khóa thì chưa cho đổi dịch vụ, vì lưu xong khóa là chuyển sang dịch vụ của nó.
  const isSaving = useIsMutating() > 0;
  const isReady = (name: AiService) => accounts[name].keySource !== null;
  const isWaiting = service !== used && !isReady(service) && isReady(used);
  return (
    <div className="grid min-w-0 gap-6">
      <Panel title="AI service">
        <div
          role="radiogroup"
          aria-label="AI service"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1"
        >
          {AI_SERVICES.map((name) => (
            <ServiceChoice
              key={name}
              service={name}
              isDisabled={isSaving}
              isSelected={name === service}
              isInUse={name === used && isReady(name)}
              onSelect={() => {
                setService(name);
                if (isReady(name)) mutate(name);
              }}
            />
          ))}
        </div>
        {isWaiting && (
          <p className="mt-3 text-sm text-muted-foreground">
            The writer keeps using {AI_SERVICE_TEXTS[used].name} until you save a{' '}
            {AI_SERVICE_TEXTS[service].name} key.
          </p>
        )}
        {error && <Notice tone="error">{messageOf(error)}</Notice>}
      </Panel>
      <KeyPanel key={`key-${service}`} service={service} account={accounts[service]} />
      <ModelPanel key={`model-${service}`} service={service} account={accounts[service]} />
    </div>
  );
}
