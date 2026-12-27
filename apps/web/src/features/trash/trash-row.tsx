import type { TrashItem } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { formatDateTime, formatDuration } from '../../components/format-date.ts';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { messageOf } from '../../services/api-error.ts';
import { trashApi } from '../../services/articles-api.ts';
import { titleOf } from '../articles/title-of.ts';
import { useRefreshArticles } from '../articles/use-refresh-articles.ts';
import { PurgeDialog } from './purge-dialog.tsx';

export function TrashRow({ item, now }: { item: TrashItem; now: number }) {
  const [isPurging, setIsPurging] = useState(false);
  const refreshArticles = useRefreshArticles();
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => trashApi.restore(item),
    onSuccess: refreshArticles,
    onError: () => {
      void refreshArticles();
    },
  });
  const remaining = Date.parse(item.purgeAt) - now;
  return (
    <li className="flex flex-wrap items-center gap-2 border-b py-4 first:pt-0 last:border-b-0 last:pb-0">
      <div className="mr-auto min-w-0">
        <p className="font-serif text-lg font-semibold wrap-anywhere">{titleOf(item)}</p>
        <p className="text-sm text-muted-foreground">
          Deleted {formatDateTime(item.deletedAt)},{' '}
          {remaining > 0 ? `${formatDuration(remaining)} left` : 'past the restore window'}
        </p>
        {error && <Notice tone="error">{messageOf(error)}</Notice>}
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={isPending || remaining <= 0}
        onClick={() => {
          mutate();
        }}
      >
        Restore
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="text-destructive"
        onClick={() => {
          setIsPurging(true);
        }}
      >
        Delete permanently
      </Button>
      {isPurging && (
        <PurgeDialog
          item={item}
          onClose={() => {
            setIsPurging(false);
          }}
        />
      )}
    </li>
  );
}
