import { plural } from '../../components/plural.ts';
import type { AdminTopic } from '@personal-hub/shared';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Dot } from '../../components/dot.tsx';
import { messageOf } from '../../services/api-error.ts';
import { topicsApi } from '../../services/site-api.ts';
import { topicColors } from './topic-colors.ts';
import { RenameTopicDialog } from './rename-topic-dialog.tsx';
import { useTopicMutation } from './use-topic-mutation.ts';

function DeleteTopicDialog({ topic, onClose }: { topic: AdminTopic; onClose: () => void }) {
  const { mutate, isPending, error } = useTopicMutation(topicsApi.remove);
  const { id, name, articleCount } = topic;
  return (
    <ConfirmDialog
      open
      title={`Delete the topic "${name}"?`}
      description={
        articleCount === 0
          ? 'No posts use this topic.'
          : `Used by ${plural(articleCount, 'post')}. The posts stay. They just lose this topic.`
      }
      confirmLabel="Delete topic"
      isPending={isPending}
      error={error}
      onConfirm={() => {
        mutate(id, { onSuccess: onClose });
      }}
      onClose={onClose}
    />
  );
}

/** Danh sách mới sau khi đổi chỗ chủ đề ở `index` với chủ đề đứng ngay trước nó. */
function swapWithPrevious(topics: AdminTopic[], index: number): string[] {
  const ids = topics.map(({ id }) => id);
  return ids.toSpliced(index - 1, 2, ...ids.slice(index - 1, index + 1).reverse());
}

type RowProps = {
  topic: AdminTopic;
  color: string | undefined;
  isFirst: boolean;
  isLast: boolean;
  isBusy: boolean;
  onMove: (direction: 'up' | 'down') => void;
};

function TopicRow({ topic, color, isFirst, isLast, isBusy, onMove }: RowProps) {
  const [dialog, setDialog] = useState<'rename' | 'delete' | null>(null);
  const close = () => {
    setDialog(null);
  };
  return (
    <li className="flex flex-wrap items-center gap-2 border-b py-3 last:border-b-0 last:pb-0">
      <Dot color={color} />
      <div className="mr-auto min-w-0">
        <p className="font-serif text-lg font-semibold wrap-anywhere">{topic.name}</p>
        <p className="text-sm text-muted-foreground">{plural(topic.articleCount, 'post')}</p>
      </div>
      <div className="flex max-sm:w-full">
        <Button
          variant="ghost"
          size="icon"
          disabled={isFirst || isBusy}
          aria-label={`Move ${topic.name} up`}
          onClick={() => {
            onMove('up');
          }}
        >
          <ArrowUp />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={isLast || isBusy}
          aria-label={`Move ${topic.name} down`}
          onClick={() => {
            onMove('down');
          }}
        >
          <ArrowDown />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Rename ${topic.name}`}
          onClick={() => {
            setDialog('rename');
          }}
        >
          Rename
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Delete ${topic.name}`}
          onClick={() => {
            setDialog('delete');
          }}
        >
          Delete
        </Button>
      </div>
      {dialog === 'rename' && <RenameTopicDialog topic={topic} onClose={close} />}
      {dialog === 'delete' && <DeleteTopicDialog topic={topic} onClose={close} />}
    </li>
  );
}

/** Thứ tự ở đây cũng là thứ tự trên trang công khai. */
export function TopicList({ topics }: { topics: AdminTopic[] }) {
  const { mutate, isPending, error } = useTopicMutation(topicsApi.reorder);
  const colors = topicColors(topics.map(({ id }) => id));
  const [moved, setMoved] = useState('');
  if (topics.length === 0) return <p>No topics yet.</p>;
  return (
    <>
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      <p role="status" className="sr-only">
        {moved}
      </p>
      <ul>
        {topics.map((topic, index) => (
          <TopicRow
            key={topic.id}
            topic={topic}
            color={colors.get(topic.id)}
            isFirst={index === 0}
            isLast={index === topics.length - 1}
            isBusy={isPending}
            onMove={(direction) => {
              const position = direction === 'up' ? index : index + 2;
              mutate(swapWithPrevious(topics, direction === 'up' ? index : index + 1), {
                onSuccess: () => {
                  setMoved(`Moved ${topic.name} to position ${position}`);
                },
              });
            }}
          />
        ))}
      </ul>
    </>
  );
}
