import type { AdminArticle } from '@personal-hub/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { session } from '../../services/session.ts';
import { toFields } from './article-fields.ts';
import { hasChanges, pickChanges } from './field-changes.ts';
import { localBackup, type StoredBackup } from './local-backup.ts';
import type { ArticleForm } from './use-article-form.ts';

const WRITE_DELAY_MS = 400;

/** Đọc một lần lúc mở bài. Bản lưu tạm mà máy chủ đã có đủ thì bỏ, không cần hỏi. */
function findPending(article: AdminArticle): StoredBackup[] {
  const saved = toFields(article);
  return localBackup.list(article.id).filter(({ key, changes }) => {
    const isUnsaved = hasChanges(saved, { ...saved, ...changes });
    if (!isUnsaved) localBackup.clear(key);
    return isUnsaved;
  });
}

/** Ghi sau khi ngừng gõ một chút, và ghi ngay khi đóng trang hay chuyển trang. */
function useDelayedWrite(write: (() => void) | null) {
  const latest = useRef(write);
  useEffect(() => {
    latest.current = write;
    if (!write) return;
    const timer = setTimeout(write, WRITE_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [write]);
  useEffect(() => {
    const writeNow = () => latest.current?.();
    window.addEventListener('pagehide', writeNow);
    return () => {
      window.removeEventListener('pagehide', writeNow);
      writeNow();
    };
  }, []);
}

/** Giữ phần chưa lưu trong trình duyệt, và hỏi khôi phục khi mở lại bài. */
export function useBackup({ article, fields, version, isDirty, restore }: ArticleForm) {
  const [ownKey] = useState(() => localBackup.newKey(article.id));
  const [waiting, setWaiting] = useState(() => findPending(article));
  const [isUnavailable, setIsUnavailable] = useState(false);
  const [pending] = waiting;

  const write = useCallback(() => {
    // Đã đăng xuất thì không để lại phần viết dở cho người dùng máy sau.
    if (session.state.get().status === 'signed-out') return;
    const savedAt = new Date().toISOString();
    const changes = pickChanges(toFields(article), fields);
    setIsUnavailable(!localBackup.write(ownKey, { version, savedAt, changes }));
  }, [ownKey, article, fields, version]);
  useDelayedWrite(isDirty ? write : null);

  useEffect(() => {
    if (!isDirty) localBackup.clear(ownKey);
  }, [isDirty, ownKey]);

  return {
    pending,
    isUnavailable,
    /** Các bản còn lại vẫn nằm trong trình duyệt và sẽ được hỏi ở lần mở sau. */
    accept: () => {
      if (!pending) return;
      restore(pending);
      // Chép sang bản của cửa sổ này trước rồi mới xóa bản cũ, để lúc nào cũng còn ít nhất một bản.
      if (localBackup.write(ownKey, pending)) localBackup.clear(pending.key);
      setWaiting([]);
    },
    discard: () => {
      if (pending) localBackup.clear(pending.key);
      setWaiting(waiting.slice(1));
    },
  };
}

export type BackupState = ReturnType<typeof useBackup>;
