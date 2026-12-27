import { plural } from '../../components/plural.ts';
import type { TrashItem } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { formatDuration } from '../../components/format-date.ts';
import { Button } from '../../components/ui/button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Field } from '../../components/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { detailsOf, isApiError, messageOf } from '../../services/api-error.ts';
import { trashApi } from '../../services/articles-api.ts';
import { titleOf } from '../articles/title-of.ts';
import { useRefreshArticles } from '../articles/use-refresh-articles.ts';
import { localBackup } from '../editor/local-backup.ts';

function describe(error: unknown): string {
  const wrong = detailsOf(error, 'PASSWORD_INCORRECT');
  if (wrong) return `${messageOf(error)} ${plural(wrong.attemptsLeft, 'attempt')} left.`;
  const blocked = detailsOf(error, 'TOO_MANY_ATTEMPTS');
  if (blocked)
    return `Too many wrong attempts. Try again in ${formatDuration(blocked.retryAfterSeconds * 1000)}. You can keep writing as usual.`;
  if (isApiError(error, 'VERSION_CONFLICT') || isApiError(error, 'ARTICLE_NOT_IN_TRASH'))
    return "The post was just changed somewhere else, so it wasn't deleted. Close this dialog and check the list.";
  return messageOf(error);
}

type PurgeDialogProps = { item: TrashItem; onClose: () => void };

/** Xóa hẳn luôn phải nhập lại mật khẩu, dù đang đăng nhập. */
export function PurgeDialog({ item, onClose }: PurgeDialogProps) {
  const [password, setPassword] = useState('');
  const refreshArticles = useRefreshArticles();
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => trashApi.purge(item, password),
    onSuccess: async () => {
      localBackup.clearAll(item.id);
      await refreshArticles();
      onClose();
    },
    onError: () => {
      setPassword('');
      void refreshArticles();
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    mutate();
  };
  return (
    <Modal
      open
      // Đã gửi đi thì không hủy được nữa, nên không để người dùng tưởng là đã hủy.
      onClose={isPending ? undefined : onClose}
      title={`Permanently delete "${titleOf(item)}"?`}
      description={
        <p>
          The post, and images used only by it, will be gone for good.{' '}
          <strong className="text-destructive">This can't be undone.</strong>
        </p>
      }
    >
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Enter your password again" error={error && describe(error)}>
          {(control) => (
            <Input
              {...control}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={({ target }) => {
                setPassword(target.value);
              }}
            />
          )}
        </Field>
        <ModalActions>
          <Button variant="outline" disabled={isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="destructive" disabled={password === '' || isPending}>
            {isPending ? 'Deleting...' : 'Delete permanently'}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
