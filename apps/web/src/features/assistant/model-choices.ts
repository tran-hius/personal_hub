import {
  AI_SERVICES,
  aiEffortSchema,
  type AiEffort,
  type AiService,
  type AssistantModel,
} from '@personal-hub/shared';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';

export type ModelChoice = AssistantModel & { service: AiService };

export const EFFORT_NAMES: Record<AiEffort, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'Extra',
  max: 'Max',
};

/** Model của mọi dịch vụ đã có khóa. Dịch vụ nào không trả lời thì bỏ qua. */
export async function loadModelChoices(): Promise<ModelChoice[]> {
  const { accounts } = await assistantSettingsApi.get();
  const ready = AI_SERVICES.filter((service) => accounts[service].keySource !== null);
  const lists = await Promise.allSettled(
    ready.map(async (service) => {
      const models = await assistantSettingsApi.models(service);
      return models.map((model) => ({ ...model, service }));
    }),
  );
  return lists.flatMap((list) => (list.status === 'fulfilled' ? list.value : []));
}

export async function chooseModel({ service, id }: ModelChoice): Promise<void> {
  await assistantSettingsApi.chooseModel(service, id);
  await assistantSettingsApi.chooseService(service);
}

/**
 * Mức suy nghĩ sẽ dùng với model này: mức đã chọn, hoặc mức gần nhất ở dưới mà model nhận.
 * `null` khi model không cho chỉnh. Nơi hiện và nơi gửi đều hỏi hàm này, nên thấy sao thì gửi vậy.
 */
export function effortFor(model: ModelChoice | undefined, wanted: AiEffort): AiEffort | null {
  const efforts = model?.efforts ?? [];
  const { options } = aiEffortSchema;
  const lower = efforts.filter((level) => options.indexOf(level) <= options.indexOf(wanted));
  return lower.at(-1) ?? efforts[0] ?? null;
}
