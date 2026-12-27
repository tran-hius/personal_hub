import type { AiEffort } from '@personal-hub/shared';
import { attempt } from '../../services/browser-storage.ts';
import { ownerDevice } from '../../services/owner-device.ts';
import type { Conversation } from './conversation.ts';

const PREFIX = 'personal-hub:assistant:';
const PANEL_KEY = 'personal-hub:assistant-panel';
const MAX_CONVERSATIONS = 30;

/** Những gì cửa sổ này đang mở. Nằm trong `sessionStorage`, nên hai cửa sổ không giẫm lên nhau. */
export type PanelState = {
  isOpen: boolean;
  isExpanded: boolean;
  activeId: string | null;
  input: string;
  effort: AiEffort;
};

const keys = () =>
  attempt(() => Object.keys(localStorage).filter((key) => key.startsWith(PREFIX)), []);

const remove = (key: string) => {
  attempt(() => {
    localStorage.removeItem(key);
  }, undefined);
};

/** Trang đóng khi câu trả lời còn dở thì yêu cầu đó đã mất, không thể đợi tiếp. */
const settle = (conversation: Conversation): Conversation => ({
  ...conversation,
  messages: conversation.messages.map((message) =>
    message.role === 'assistant' && message.state === 'running'
      ? { ...message, state: 'stopped' }
      : message,
  ),
});

function readConversation(key: string): Conversation | null {
  return attempt(() => settle(JSON.parse(localStorage.getItem(key) ?? '') as Conversation), null);
}

/** Mỗi cuộc trò chuyện một khóa riêng, để hai cửa sổ cùng chat không xóa mất của nhau. */
export const conversationStorage = {
  /** Mới nhất trước. */
  list: (): Conversation[] =>
    keys()
      .map(readConversation)
      .filter((conversation) => conversation !== null)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),

  find: (id: string): Conversation | null => readConversation(PREFIX + id),

  /**
   * Đầy chỗ thì bỏ dần các cuộc trò chuyện cũ nhất. Vừa đăng xuất ở cửa sổ khác thì không ghi nữa,
   * nếu không thì câu trả lời về muộn sẽ nằm lại cho người dùng máy sau đó.
   */
  save(conversation: Conversation): void {
    if (!ownerDevice.isOwner()) return;
    const others = conversationStorage.list().filter(({ id }) => id !== conversation.id);
    for (const { id } of others.slice(MAX_CONVERSATIONS - 1)) remove(PREFIX + id);
    const kept = others.slice(0, MAX_CONVERSATIONS - 1);
    const value = JSON.stringify(conversation);
    const write = () =>
      attempt(() => {
        localStorage.setItem(PREFIX + conversation.id, value);
        return true;
      }, false);
    while (!write()) {
      const oldest = kept.pop();
      if (!oldest) return;
      remove(PREFIX + oldest.id);
    }
  },

  remove: (id: string) => {
    remove(PREFIX + id);
  },

  readPanel: (): Partial<PanelState> =>
    attempt(() => JSON.parse(sessionStorage.getItem(PANEL_KEY) ?? '{}') as Partial<PanelState>, {}),

  savePanel: (panel: PanelState) => {
    attempt(() => {
      sessionStorage.setItem(PANEL_KEY, JSON.stringify(panel));
    }, undefined);
  },

  /** Đăng xuất thì người dùng máy sau đó không đọc được gì. */
  clear: () => {
    for (const key of keys()) remove(key);
    attempt(() => {
      sessionStorage.removeItem(PANEL_KEY);
    }, undefined);
  },
};
