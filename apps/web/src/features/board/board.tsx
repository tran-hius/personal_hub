import type { ArticleListItem, Idea } from '@personal-hub/shared';
import { useState, type ReactNode } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { cn } from '../../components/ui/cn.ts';
import { SectionLink } from '../site/section-link.tsx';
import { BoardCardItem } from './board-card.tsx';
import {
  cardsByColumn,
  COLUMN_NAMES,
  COLUMNS,
  isPublicMove,
  moveBetween,
  nameOf,
  type BoardCard,
  type ColumnId,
} from './columns.ts';
import { useMoveCard, type CardMove } from './use-move-card.ts';

/** Bài đã đăng chỉ tăng chứ không giảm, nên không hiện hết ở đây. */
const PUBLISHED_SHOWN = 10;

type ColumnProps = {
  id: ColumnId;
  count: number;
  canDrop: boolean;
  onDrop: () => void;
  children: ReactNode;
};

const Column = ({ id, count, canDrop, onDrop, children }: ColumnProps) => (
  <section
    aria-label={COLUMN_NAMES[id]}
    data-column={id}
    onDragOver={(event) => {
      if (canDrop) event.preventDefault();
    }}
    onDrop={(event) => {
      if (!canDrop) return;
      event.preventDefault();
      onDrop();
    }}
    className={cn(
      'grid min-w-0 content-start gap-3 rounded-xl border bg-card p-4',
      canDrop && 'border-primary',
    )}
  >
    <h2 className="flex items-baseline justify-between gap-3 text-lg">
      {COLUMN_NAMES[id]}
      <span className="font-mono text-sm font-normal text-muted-foreground tabular-nums">
        {count}
      </span>
    </h2>
    {count === 0 && <p className="text-sm text-muted-foreground">Nothing here yet.</p>}
    {children}
  </section>
);

type PublicMoveDialogProps = {
  pending: CardMove;
  isPending: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/** Lỗi thì đóng hộp và hiện ngay trên thẻ, vì ở đó có link mở bài để sửa. */
function PublicMoveDialog({ pending, ...actions }: PublicMoveDialogProps) {
  const isPublishing = pending.move === 'publish';
  const title = nameOf(pending.card);
  return (
    <ConfirmDialog
      open
      title={isPublishing ? `Publish "${title}"?` : `Unpublish "${title}"?`}
      description={
        <p>
          {isPublishing
            ? 'Readers will see it in a few minutes.'
            : 'It goes back to being a draft, and readers can no longer open it.'}
        </p>
      }
      confirmLabel={isPublishing ? 'Publish' : 'Unpublish'}
      isDangerous={!isPublishing}
      error={null}
      {...actions}
    />
  );
}

type BoardProps = { ideas: Idea[]; articles: ArticleListItem[] };

/** Bốn cột từ lúc có ý tới lúc đăng. */
export function Board({ ideas, articles }: BoardProps) {
  const [dragged, setDragged] = useState<BoardCard | null>(null);
  const [pending, setPending] = useState<CardMove | null>(null);
  const moving = useMoveCard();
  const { isPending } = moving;
  const cardsIn = cardsByColumn(ideas, articles);
  const start = (request: CardMove) => {
    if (isPublicMove(request.move)) setPending(request);
    else moving.start(request);
  };
  const closeDialog = () => {
    setPending(null);
  };
  const toItem = (card: BoardCard) => (
    <BoardCardItem
      key={card.id}
      card={card}
      isDisabled={isPending}
      error={moving.errorOf(card)}
      onMove={(move) => {
        start({ card, move });
      }}
      onDragStart={() => {
        setDragged(card);
      }}
      onDragEnd={() => {
        setDragged(null);
      }}
    />
  );
  return (
    <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((id) => {
        const cards = cardsIn(id);
        const move = dragged ? moveBetween(dragged.column, id) : undefined;
        const shown = id === 'published' ? cards.slice(0, PUBLISHED_SHOWN) : cards;
        return (
          <Column
            key={id}
            id={id}
            count={cards.length}
            canDrop={move !== undefined}
            onDrop={() => {
              setDragged(null);
              if (dragged && move) start({ card: dragged, move });
            }}
          >
            <ul className="grid gap-3">{shown.map(toItem)}</ul>
            {shown.length < cards.length && (
              <SectionLink to="/admin/articles?status=published">
                View all {cards.length} posts
              </SectionLink>
            )}
          </Column>
        );
      })}
      <p role="status" className="sr-only">
        {moving.message}
      </p>
      {pending && (
        <PublicMoveDialog
          pending={pending}
          isPending={isPending}
          onConfirm={() => {
            moving.start(pending, closeDialog);
          }}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
