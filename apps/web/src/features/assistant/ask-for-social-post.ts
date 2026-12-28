import { assistant } from './assistant-store.ts';

const REQUEST =
  'Write two short posts that share the article I have open: one for Facebook, one for LinkedIn. Use the same language as the article, only facts that are in it, and no more than two hashtags. Reply in the chat, without making a draft.';

/** Mở trợ lý với câu lệnh soạn sẵn. Chủ trang đọc lại rồi mới tự bấm gửi. */
export function askForSocialPost(): void {
  const { input } = assistant.state.get();
  const isFree = input.trim() === '';
  assistant.setPanel({
    isOpen: true,
    sharesDraft: true,
    input: isFree ? REQUEST : `${input.trimEnd()}\n\n${REQUEST}`,
  });
}
