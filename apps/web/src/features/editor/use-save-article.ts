import type { AdminArticle, UpdateArticleInput } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { isApiError } from '../../services/api-error.ts';
import { articlesApi, type ArticleAction } from '../../services/articles-api.ts';
import { useRefreshArticles } from '../articles/use-refresh-articles.ts';
import { toFields, toUpdateInput } from './article-fields.ts';
import { hasChanges, pickChanges } from './field-changes.ts';
import type { ArticleForm } from './use-article-form.ts';

type WriteAction = 'save' | 'autosave' | 'publish';
type SaveAction = ArticleAction | WriteAction;

type Changes = Omit<UpdateArticleInput, 'version'>;

/**
 * Phiên bản tăng mà chữ không đổi, ví dụ vừa đánh dấu sẵn sàng hay ghim ở cửa sổ khác, thì lưu tiếp được.
 * Vừa được đăng ở nơi khác thì không, vì lưu là đưa phần viết dở ra công khai.
 */
const isSameText = ({ article, version }: ArticleForm, current: AdminArticle) =>
  version === article.version &&
  (current.status === 'draft' || current.status === article.status) &&
  !hasChanges(toFields(article), toFields(current));

/**
 * Gặp xung đột thì xem thử máy chủ đã có đúng phần vừa gửi chưa. Lần lưu trước tới nơi mà mất câu trả lời
 * thì đó là xung đột với chính mình, không cần hỏi ai.
 */
async function saveChanges(form: ArticleForm, version: number, changes: Changes) {
  const { article, fields } = form;
  try {
    return await articlesApi.update(article.id, { version, ...changes });
  } catch (error) {
    if (!isApiError(error, 'VERSION_CONFLICT')) throw error;
    const current = await articlesApi.get(article.id);
    const saved = toFields(current);
    if (isSameText(form, current))
      return articlesApi.update(article.id, { version: current.version, ...changes });
    if (hasChanges(saved, { ...saved, ...pickChanges(toFields(article), fields) })) throw error;
    return current;
  }
}

/**
 * Lưu hoặc đăng, từ phiên bản mà người viết đang thấy hoặc từ `latest` khi họ đã chọn lưu đè.
 * Chỉ các việc này mới lưu phần đang viết. Gỡ và ghim không được đưa phần viết dở ra công khai.
 */
function useWriting(form: ArticleForm) {
  const { article, fields, version, isDirty, acceptSaved, acceptAction } = form;
  return async (action: WriteAction, latest?: AdminArticle) => {
    let current = latest ?? article;
    if (isDirty) {
      const changes = toUpdateInput(toFields(article), fields);
      const isAutosave = action === 'autosave' && { isAutosave: true };
      current = await saveChanges(form, latest?.version ?? version, { ...changes, ...isAutosave });
      acceptSaved(current, fields);
    }
    if (action === 'publish') acceptAction(await articlesApi.act(current, action));
  };
}

const isWriting = (action: SaveAction): action is WriteAction =>
  action === 'save' || action === 'autosave' || action === 'publish';

/** Gỡ, ghim, bỏ ghim không đụng tới nội dung, nên bài đã đổi ở nơi khác thì làm lại trên bản mới nhất. */
async function actOnLatest(article: AdminArticle, action: ArticleAction): Promise<AdminArticle> {
  try {
    return await articlesApi.act(article, action);
  } catch (error) {
    if (!isApiError(error, 'VERSION_CONFLICT')) throw error;
    return articlesApi.act(await articlesApi.get(article.id), action);
  }
}

/** Hai lần bấm sát nhau tới trước khi nút kịp khóa, nên phải tự chặn lần thứ hai. */
function useOneAtATime<T>(start: (input: T, options: { onSettled: () => void }) => void) {
  const isRunning = useRef(false);
  return useCallback(
    (input: T) => {
      if (isRunning.current) return;
      isRunning.current = true;
      const onSettled = () => {
        isRunning.current = false;
      };
      start(input, { onSettled });
    },
    [start],
  );
}

/** Lưu và đổi trạng thái của bài đang mở. */
export function useSaveArticle(form: ArticleForm) {
  const refreshArticles = useRefreshArticles();
  const onSettled = () => {
    void refreshArticles();
  };
  const { article, reset, acceptAction } = form;
  const write = useWriting(form);

  const mutation = useMutation({
    mutationFn: async (action: SaveAction) => {
      if (isWriting(action)) await write(action);
      else acceptAction(await actOnLatest(article, action));
    },
    onSettled,
  });
  const { mutate, variables } = mutation;
  const run = useOneAtATime<SaveAction>(mutate);

  /** Chủ trang đã chọn rõ ràng: lấy bản trên máy chủ, hoặc lưu đè rồi làm tiếp việc đang dở. */
  const conflict = useMutation({
    mutationFn: async (keep: 'theirs' | 'mine') => {
      const latest = await articlesApi.get(article.id);
      if (keep === 'theirs') reset(latest);
      else await write(variables === 'publish' ? 'publish' : 'save', latest);
    },
    onSuccess: mutation.reset,
    onSettled,
  });

  const hasConflict = isApiError(mutation.error, 'VERSION_CONFLICT');
  return {
    run,
    isPending: mutation.isPending,
    error: hasConflict ? null : mutation.error,
    dismissError: mutation.reset,
    hasConflict,
    /** Tự lưu gặp xung đột thì chỉ báo, không bật hộp thoại chen vào lúc đang gõ. */
    isAutosavePaused: hasConflict && variables === 'autosave',
    wasPublishing: variables === 'publish',
    conflict,
  };
}

export type SaveArticle = ReturnType<typeof useSaveArticle>;
