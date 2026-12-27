import type { ArticleFields } from './article-fields.ts';

/** `version` là phiên bản trên máy chủ mà phần chưa lưu này dựa vào. Chỉ giữ những trường đã sửa. */
export type Backup = { version: number; savedAt: string; changes: Partial<ArticleFields> };
export type StoredBackup = Backup & { key: string };

const PREFIX = 'bai-chua-luu:';
const prefixOf = (articleId: string) => `${PREFIX}${articleId}:`;

function keysWith(prefix: string): string[] {
  try {
    return Object.keys(localStorage).filter((key) => key.startsWith(prefix));
  } catch {
    return [];
  }
}

function parse(key: string): StoredBackup | null {
  try {
    return { ...(JSON.parse(localStorage.getItem(key) ?? '') as Backup), key };
  } catch {
    return null;
  }
}

/**
 * Bản lưu tạm trong trình duyệt, để lỡ đóng trang không mất bài.
 * Mỗi cửa sổ giữ một bản riêng, để cửa sổ này lưu xong không xóa phần viết dở của cửa sổ kia.
 * Trình duyệt có thể chặn hoặc hết chỗ. Khi đó chỉ mất tính năng này, không làm hỏng việc viết.
 */
export const localBackup = {
  newKey: (articleId: string): string => `${prefixOf(articleId)}${crypto.randomUUID()}`,

  /** Mọi bản lưu tạm của một bài, mới nhất trước. */
  list: (articleId: string): StoredBackup[] =>
    keysWith(prefixOf(articleId))
      .map(parse)
      .filter((backup) => backup !== null)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt)),

  hasAny: (): boolean => keysWith(PREFIX).length > 0,

  write(key: string, { version, savedAt, changes }: Backup): boolean {
    try {
      localStorage.setItem(key, JSON.stringify({ version, savedAt, changes }));
      return true;
    } catch {
      return false;
    }
  },

  clear(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // Không xóa được thì lần mở sau sẽ hỏi lại, không mất gì.
    }
  },

  /** Xóa mọi bản lưu tạm của một bài, hoặc của tất cả các bài. */
  clearAll(articleId?: string): void {
    const prefix = articleId === undefined ? PREFIX : prefixOf(articleId);
    for (const key of keysWith(prefix)) localBackup.clear(key);
  },
};
