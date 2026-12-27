import type { ArticleListItem } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { articlesApi } from '../../services/articles-api.ts';
import { titleOf } from './title-of.ts';
import { useRefreshArticles } from './use-refresh-articles.ts';

type TrashDialogProps = {
  article: Pick<ArticleListItem, 'id' | 'version' | 'title' | 'status'>;
  onClose: () => void;
};

export function TrashDialog({ article, onClose }: TrashDialogProps) {
  const refreshArticles = useRefreshArticles();
  const navigate = useNavigate();
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => articlesApi.moveToTrash(article),
    onSuccess: async () => {
      await refreshArticles();
      await navigate('/admin/articles');
      onClose();
    },
  });
  return (
    <ConfirmDialog
      open
      title={`Move "${titleOf(article)}" to trash?`}
      description={
        <>
          <p>You can restore it within 48 hours. After that it is permanently deleted.</p>
          {article.status === 'published' && <p>It will disappear from the public site.</p>}
        </>
      }
      confirmLabel="Move to trash"
      isPending={isPending}
      error={error}
      onConfirm={() => {
        mutate();
      }}
      onClose={onClose}
    />
  );
}
