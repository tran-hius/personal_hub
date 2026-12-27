import { useEffect } from 'react';
import type { PromptBarModel } from '../../components/react-bits/prompt-bar.tsx';
import { AI_SERVICE_TEXTS } from '../assistant-settings/ai-services.ts';
import { assistant } from './assistant-store.ts';
import { chooseModel, EFFORT_NAMES, loadModelChoices } from './model-choices.ts';
import { useAssistant, useCurrentModel } from './use-assistant.ts';

/** Danh sách model và mức suy nghĩ cho ô chat. Đổi ở đây là đổi thật ở lần hỏi tiếp theo. */
export function useComposerModels(attempt: (work: () => Promise<void>) => Promise<void>) {
  const { models } = useAssistant();
  const { id, model, effort } = useCurrentModel();
  const load = () => {
    // Model đang dùng có sẵn trong danh sách thì không cần hỏi lại hai dịch vụ.
    if (id === null || model) return;
    loadModelChoices().then(
      (found) => {
        assistant.setPanel({ models: found });
      },
      () => undefined,
    );
  };
  useEffect(load, [id]);

  const choices = models.map(({ id: key, name, service }): PromptBarModel => {
    const { icon, name: owner } = AI_SERVICE_TEXTS[service];
    return { key, name, icon: <img src={icon} alt={owner} className="size-4 object-contain" /> };
  });
  const efforts = model?.efforts ?? [];
  const bar = {
    // Chưa tải xong, hoặc khóa không còn dùng được model này, thì vẫn cho thấy tên của nó.
    models: id === null || model ? choices : [{ key: id, name: id }, ...choices],
    modelKey: id ?? '',
    onModelChange: (key: string) => {
      const chosen = models.find((choice) => choice.id === key);
      if (!chosen) return;
      void attempt(async () => {
        await chooseModel(chosen);
        await assistant.checkReadiness();
      });
    },
    efforts: efforts.map((level) => EFFORT_NAMES[level]),
    effortIndex: effort ? efforts.indexOf(effort) : 0,
    onEffortChange: (index: number) => {
      const level = efforts[index];
      if (level) assistant.setPanel({ effort: level });
    },
  };
  /** Lần tải trước hỏng, ví dụ lúc máy chủ đang thức dậy, thì mở danh sách là thử lại. */
  return { bar, load };
}
