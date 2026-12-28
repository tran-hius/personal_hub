import type { AssistantDraft } from '@personal-hub/shared';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { messageOf } from '../../services/api-error.ts';
import { articlesApi } from '../../services/articles-api.ts';
import { assistant } from './assistant-store.ts';
import type { Answer } from './conversation.ts';
import { useOpenArticleNow } from './use-assistant.ts';

const editorOf = (id: string) => `/admin/articles/${id}`;

/** Lưu bằng quyền của chủ trang, qua đúng đường mà trình soạn vẫn dùng. Luôn là bản nháp. */
async function saveAsDraft(draft: AssistantDraft): Promise<string> {
  const { id, version } = await articlesApi.create({ type: 'post' });
  await articlesApi.update(id, { version, ...draft });
  return id;
}

function useSaveDraft(answer: Answer, draft: AssistantDraft) {
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setIsSaving(true);
    setError(null);
    try {
      const id = await saveAsDraft(draft);
      assistant.changeAnswer(answer.id, () => ({ savedAs: id }));
      await navigate(editorOf(id));
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setIsSaving(false);
    }
  };
  return { save, isSaving, error };
}

/** Điền bản nháp vào bài đang mở. Bài đó có phần chưa lưu thì hỏi trước, vì phần đó sẽ mất. */
function FillOpenArticle({ draft, isLocked }: { draft: AssistantDraft; isLocked: boolean }) {
  const article = useOpenArticleNow();
  const [isAsking, setIsAsking] = useState(false);
  if (!article) return null;
  const fill = () => {
    article.replaceText(draft);
    setIsAsking(false);
  };
  return (
    <>
      <Button
        size="sm"
        disabled={isLocked}
        onClick={() => {
          if (article.hasUnsavedChanges()) setIsAsking(true);
          else fill();
        }}
      >
        Put in this post
      </Button>
      <ConfirmDialog
        open={isAsking}
        title="Replace your unsaved changes?"
        description="The post you're editing has changes that aren't saved. Putting this draft in replaces them."
        confirmLabel="Replace"
        isPending={false}
        error={null}
        onConfirm={fill}
        onClose={() => {
          setIsAsking(false);
        }}
      />
    </>
  );
}

type DraftActionsProps = {
  answer: Answer;
  draft: AssistantDraft;
  isLocked: boolean;
  children?: ReactNode;
};

/** Những việc chỉ chủ trang làm được với một bản nháp. Không có nút đăng: đăng là việc của trình soạn. */
export function DraftActions({ answer, draft, isLocked, children }: DraftActionsProps) {
  const isEditing = useOpenArticleNow() !== null;
  const { save, isSaving, error } = useSaveDraft(answer, draft);
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <FillOpenArticle draft={draft} isLocked={isLocked} />
        {answer.savedAs === null ? (
          <Button
            size="sm"
            variant={isEditing ? 'outline' : 'default'}
            disabled={isLocked || isSaving}
            onClick={() => void save()}
          >
            {isSaving ? 'Saving...' : 'Save as a new draft'}
          </Button>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link to={editorOf(answer.savedAs)}>Open the saved draft</Link>
          </Button>
        )}
        {children}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
