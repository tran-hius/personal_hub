import { useEffect, useRef } from 'react';
import type { ArticleForm } from './use-article-form.ts';
import type { SaveArticle } from './use-save-article.ts';

const IDLE_MS = 3000;

/**
 * Bài nháp tự lưu lên máy chủ khi ngừng gõ, để đổi máy vẫn viết tiếp được. Bài đã đăng thì không,
 * vì lưu là người đọc thấy ngay phần đang viết dở.
 *
 * Chỉ hẹn giờ khi nội dung đổi, nên lưu hỏng hay gặp xung đột thì không tự thử lại mãi.
 */
export function useAutosave({ article, fields, isDirty }: ArticleForm, saving: SaveArticle): void {
  // Đổi loại bài thì đợi bấm lưu, vì ghi chú thay luôn tiêu đề và mô tả đã viết.
  const canSave = article.status === 'draft' && isDirty && fields.type === article.type;
  const latest = useRef(saving);
  useEffect(() => {
    latest.current = saving;
  }, [saving]);
  useEffect(() => {
    if (!canSave) return;
    const timer = setTimeout(() => {
      const { hasConflict, run } = latest.current;
      if (!hasConflict) run('autosave');
    }, IDLE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [canSave, fields]);
}
