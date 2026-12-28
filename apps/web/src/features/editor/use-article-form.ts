import type { AdminArticle } from '@personal-hub/shared';
import { useMemo, useState } from 'react';
import { toFields, type ArticleFields } from './article-fields.ts';
import { hasChanges, mergeAfterSave } from './field-changes.ts';
import type { Backup } from './local-backup.ts';
import type { ArticleText } from './markdown-file.ts';

type FormState = {
  /** Bản mới nhất nhận từ máy chủ. */
  article: AdminArticle;
  /** Phiên bản mà phần đang sửa dựa vào. Cũ hơn `article.version` khi khôi phục một bản lưu tạm cũ. */
  version: number;
  fields: ArticleFields;
};
export type SetField = <K extends keyof ArticleFields>(name: K, value: ArticleFields[K]) => void;

const stateOf = (article: AdminArticle): FormState => ({
  article,
  version: article.version,
  fields: toFields(article),
});

/** Đăng, gỡ, ghim không lưu phần đang viết dở, nên phần đó được giữ lại trên bản mới. */
function afterAction(current: FormState, next: AdminArticle): FormState {
  const saved = toFields(current.article);
  const latest = toFields(next);
  const isUpToDate =
    !hasChanges(saved, current.fields) ||
    next.version === current.version + 1 ||
    (current.version === current.article.version && !hasChanges(saved, latest));
  return {
    ...current,
    article: next,
    // Có người sửa chữ của bài ở giữa thì giữ phiên bản cũ, để lần lưu sau vẫn được hỏi giữ bản nào.
    version: isUpToDate ? next.version : current.version,
    fields: mergeAfterSave(saved, current.fields, latest),
  };
}

/** Đặt phần viết dở lên bản hiện tại. Phần đó dựa trên bản cũ thì lúc lưu máy chủ sẽ báo xung đột. */
const withBackup = (current: FormState, { version, changes }: Backup): FormState => ({
  ...current,
  version,
  fields: { ...toFields(current.article), ...changes },
});

const withText = (current: FormState, text: ArticleText): FormState => {
  const { title, excerpt, content, references } = text;
  const fields = { ...current.fields, title, excerpt, content, references };
  return { ...current, fields };
};

type Update = (change: (current: FormState) => FormState) => void;

const createActions = (update: Update) => ({
  setField: ((name, value) => {
    update((current) => ({ ...current, fields: { ...current.fields, [name]: value } }));
  }) as SetField,

  acceptSaved: (saved: AdminArticle, sent: ArticleFields) => {
    update((current) => ({
      ...stateOf(saved),
      fields: mergeAfterSave(sent, current.fields, toFields(saved)),
    }));
  },

  acceptAction: (next: AdminArticle) => {
    update((current) => afterAction(current, next));
  },

  reset: (latest: AdminArticle) => {
    update(() => stateOf(latest));
  },

  restore: (backup: Backup) => {
    update((current) => withBackup(current, backup));
  },

  /** Thay toàn bộ chữ của bài, từ lịch sử hoặc từ một file. */
  replaceText: (text: ArticleText) => {
    update((current) => withText(current, text));
  },
});

/** Phần đang sửa của một bài, tách khỏi bản đã lưu trên máy chủ. */
export function useArticleForm(initial: AdminArticle) {
  const [state, setState] = useState(() => stateOf(initial));
  const [actions] = useState(() => createActions(setState));
  const { article, fields } = state;
  const isDirty = useMemo(() => hasChanges(toFields(article), fields), [article, fields]);
  return { ...state, ...actions, isDirty };
}

export type ArticleForm = ReturnType<typeof useArticleForm>;
