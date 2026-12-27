import type { AiService, AssistantSettings } from '@personal-hub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import { assistant } from '../assistant/assistant-store.ts';
import { useAssistant } from '../assistant/use-assistant.ts';

const SETTINGS_KEY = ['assistant-settings'] as const;
const MODELS_KEY = ['assistant-models'] as const;

/** Khung chat cũng đổi được model. Đổi ở đó thì trang này tải lại để hiện đúng. */
export function useAssistantSettings() {
  const query = useQuery({ queryKey: SETTINGS_KEY, queryFn: assistantSettingsApi.get });
  const { readiness } = useAssistant();
  const modelInChat = typeof readiness === 'object' ? readiness.model : null;
  const { data, refetch } = query;
  useEffect(() => {
    const isOutdated = data && modelInChat && data.accounts[data.service].model !== modelInChat;
    if (isOutdated) void refetch();
  }, [modelInChat]);
  return query;
}

/** Hỏi chính dịch vụ xem khóa này dùng được những model nào, nên danh sách không bao giờ cũ. */
export const useAssistantModels = (service: AiService, keyHint: string) =>
  useQuery({
    queryKey: [...MODELS_KEY, service, keyHint],
    queryFn: () => assistantSettingsApi.models(service),
    staleTime: 10 * 60_000,
  });

/** Một thay đổi của thiết lập. Xong thì trang này và khung chat cùng thấy bản mới. */
export function useSettingsChange<Input>(change: (input: Input) => Promise<AssistantSettings>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: (settings) => {
      queryClient.setQueryData(SETTINGS_KEY, settings);
      void assistant.checkReadiness();
    },
  });
}
