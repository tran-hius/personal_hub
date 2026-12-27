import { useEffect, useRef } from 'react';
import { Observable } from '../../services/observable.ts';
import type { ArticleText } from './markdown-file.ts';
import type { ArticleForm } from './use-article-form.ts';

/** Bài đang mở trong trình soạn, để trợ lý đọc và điền vào khi chủ trang bấm. */
export type OpenArticle = {
  read: () => ArticleText;
  hasUnsavedChanges: () => boolean;
  replaceText: (text: ArticleText) => void;
};
export const openArticle = new Observable<OpenArticle | null>(null);

/** Báo cho phần còn lại của trang biết bài nào đang mở, cho tới khi rời trình soạn. */
export function useOpenArticle(form: ArticleForm): void {
  const latest = useRef(form);
  useEffect(() => {
    latest.current = form;
  }, [form]);
  useEffect(() => {
    const article: OpenArticle = {
      read: () => {
        const { title, excerpt, content, references } = latest.current.fields;
        return { title, excerpt, content, references };
      },
      hasUnsavedChanges: () => latest.current.isDirty,
      replaceText: (text) => {
        latest.current.replaceText(text);
      },
    };
    openArticle.set(article);
    return () => {
      if (openArticle.get() === article) openArticle.set(null);
    };
  }, []);
}
