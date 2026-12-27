import { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { openArticle } from '../editor/open-article.ts';
import { assistant } from './assistant-store.ts';
import { effortFor } from './model-choices.ts';
import { contextOf } from './page-context.ts';

export const useAssistant = () =>
  useSyncExternalStore(assistant.state.subscribe, assistant.state.get, assistant.state.get);

export const useOpenArticleNow = () =>
  useSyncExternalStore(openArticle.subscribe, openArticle.get, () => null);

/** Model đang dùng, và mức suy nghĩ sẽ gửi cho nó. */
export function useCurrentModel() {
  const { readiness, models, effort } = useAssistant();
  const id = typeof readiness === 'object' ? readiness.model : null;
  const model = models.find((choice) => choice.id === id);
  return { id, model, effort: effortFor(model, effort) };
}

/** Gửi câu hỏi kèm ngữ cảnh của trang đang đứng đúng lúc bấm gửi. */
export function useAsk() {
  const { pathname } = useLocation();
  const { sharesDraft } = useAssistant();
  const { effort } = useCurrentModel();
  const options = () => ({ context: contextOf(pathname, sharesDraft), effort });
  return {
    /** Gửi một câu có sẵn. Chữ đang gõ dở trong ô chat vẫn còn. */
    ask: (text: string) => void assistant.send(text, options()),
    /** Gửi những gì trong ô chat rồi để trống ô đó. */
    askTyped: () => {
      const { input, attachments, runningId } = assistant.state.get();
      if (runningId !== null) return;
      assistant.setPanel({ input: '', attachments: [] });
      void assistant.send(input, options(), attachments);
    },
    retry: () => void assistant.retry(options()),
  };
}
