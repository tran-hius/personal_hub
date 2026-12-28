import { useQuery } from '@tanstack/react-query';
import type { Blocker } from 'react-router';
import { formatDateTime } from '../../components/format-date.ts';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { messageOf } from '../../services/api-error.ts';
import { articlesApi } from '../../services/articles-api.ts';
import type { ArticleForm } from './use-article-form.ts';
import type { BackupState } from './use-backup.ts';
import type { SaveArticle } from './use-save-article.ts';

/** Mở lại bài mà trong trình duyệt còn phần chưa lưu. */
function RecoveryDialog({ backup, form }: { backup: BackupState; form: ArticleForm }) {
  const { pending, accept, discard } = backup;
  if (!pending) return null;
  const isOutdated = pending.version !== form.article.version;
  return (
    <Modal
      open
      title="Unsaved changes"
      description={
        <>
          <p>This browser still has what you wrote on {formatDateTime(pending.savedAt)}.</p>
          {isOutdated && (
            <p>
              The post on the server has been edited since. Restoring only places your text on top
              of the new version for you to check. When you save, you'll be asked which version to
              keep.
            </p>
          )}
        </>
      }
    >
      <ModalActions>
        <Button variant="outline" onClick={discard}>
          Discard unsaved changes
        </Button>
        <Button onClick={accept}>Restore</Button>
      </ModalActions>
    </Modal>
  );
}

/** Bài đã được lưu ở cửa sổ khác. Không bao giờ tự chọn thay chủ trang. */
function ConflictDialog({ saving, form }: { saving: SaveArticle; form: ArticleForm }) {
  const { hasConflict, isAutosavePaused, conflict, dismissError, wasPublishing } = saving;
  const isOpen = hasConflict && !isAutosavePaused;
  const { id, status } = form.article;
  const { data: latest } = useQuery({
    queryKey: ['conflict', id],
    queryFn: () => articlesApi.get(id),
    enabled: isOpen,
    gcTime: 0,
  });
  return (
    <Modal
      open={isOpen}
      onClose={dismissError}
      title="This post was edited somewhere else"
      description={
        <>
          <p>Nothing has been overwritten. Which version do you want to keep?</p>
          <p>
            Using the server version discards the unsaved changes here
            {wasPublishing && ", and the post won't be published until you check it"}. Overwriting
            only replaces the parts you edited.
          </p>
          {latest?.status === 'published' && status === 'draft' && (
            <p>
              <strong>The other version is published.</strong> If you overwrite it, readers will see
              it right away.
            </p>
          )}
        </>
      }
    >
      {conflict.error && <Notice tone="error">{messageOf(conflict.error)}</Notice>}
      <ModalActions>
        <Button
          variant="outline"
          disabled={conflict.isPending}
          onClick={() => {
            conflict.mutate('theirs');
          }}
        >
          Use the server version
        </Button>
        <Button
          disabled={conflict.isPending}
          onClick={() => {
            conflict.mutate('mine');
          }}
        >
          Overwrite with this version
        </Button>
      </ModalActions>
    </Modal>
  );
}

function LeaveDialog({ blocker, isKept }: { blocker: Blocker; isKept: boolean }) {
  if (blocker.state !== 'blocked') return null;
  const { proceed, reset } = blocker;
  return (
    <Modal
      open
      onClose={reset}
      title="Leave with unsaved changes?"
      description={
        isKept
          ? "Your unsaved changes stay in this browser, and you'll be asked to restore them when you reopen the post."
          : 'This browser blocks local backups, so your unsaved changes will be lost.'
      }
    >
      <ModalActions>
        <Button variant="outline" onClick={proceed}>
          Leave
        </Button>
        <Button onClick={reset}>Stay</Button>
      </ModalActions>
    </Modal>
  );
}

type EditorDialogsProps = {
  form: ArticleForm;
  backup: BackupState;
  saving: SaveArticle;
  blocker: Blocker;
};

export const EditorDialogs = ({ form, backup, saving, blocker }: EditorDialogsProps) => (
  <>
    <RecoveryDialog backup={backup} form={form} />
    <ConflictDialog saving={saving} form={form} />
    <LeaveDialog blocker={blocker} isKept={!backup.isUnavailable} />
  </>
);
