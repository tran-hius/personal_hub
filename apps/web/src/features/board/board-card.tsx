import { ArrowRightLeft } from 'lucide-react';
import { Link } from 'react-router';
import { ActionMenu } from '../../components/action-menu.tsx';
import { formatDateTime } from '../../components/format-date.ts';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { DropdownMenuItem, DropdownMenuLabel } from '../../components/ui/dropdown-menu.tsx';
import { isApiError, messageOf } from '../../services/api-error.ts';
import { ARTICLE_TYPE_LABELS } from '../articles/article-types.ts';
import { titleOf } from '../articles/title-of.ts';
import {
  COLUMN_NAMES,
  COLUMNS,
  moveBetween,
  nameOf,
  type BoardCard,
  type Move,
} from './columns.ts';

const CardText = ({ card }: { card: BoardCard }) =>
  card.kind === 'idea' ? (
    <p className="line-clamp-4 wrap-anywhere whitespace-pre-line">{card.idea.text}</p>
  ) : (
    <Link
      to={`/admin/articles/${card.id}`}
      // Trình duyệt mặc định kéo cái link, chứ không kéo cả thẻ.
      draggable={false}
      className="font-serif text-lg leading-snug font-semibold wrap-anywhere hover:underline"
    >
      {titleOf(card.article)}
    </Link>
  );

function CardNote({ card }: { card: BoardCard }) {
  const time = card.kind === 'idea' ? card.idea.createdAt : card.article.updatedAt;
  return (
    <p className="mr-auto text-sm text-muted-foreground">
      {card.kind === 'article' && card.article.type !== 'post' && (
        <span className="mr-3">{ARTICLE_TYPE_LABELS[card.article.type]}</span>
      )}
      <time dateTime={time}>{formatDateTime(time)}</time>
    </p>
  );
}

type MoveMenuProps = { card: BoardCard; isDisabled: boolean; onMove: (move: Move) => void };

const MoveMenu = ({ card, isDisabled, onMove }: MoveMenuProps) => (
  <ActionMenu
    isDisabled={isDisabled}
    trigger={
      <Button variant="ghost" size="icon" aria-label={`Move ${nameOf(card)}`} title="Move">
        <ArrowRightLeft />
      </Button>
    }
  >
    <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
      Move to
    </DropdownMenuLabel>
    {COLUMNS.map((column) => {
      const move = moveBetween(card.column, column);
      return (
        move && (
          <DropdownMenuItem
            key={column}
            onSelect={() => {
              onMove(move);
            }}
          >
            {COLUMN_NAMES[column]}
          </DropdownMenuItem>
        )
      );
    })}
  </ActionMenu>
);

const Problem = ({ card, error }: { card: BoardCard; error: Error }) => (
  <Notice tone="error">
    {messageOf(error)}{' '}
    {isApiError(error, 'ARTICLE_NOT_PUBLISHABLE') && (
      <Link to={`/admin/articles/${card.id}`} className="underline">
        Open the post and select Publish to see what needs fixing.
      </Link>
    )}
  </Notice>
);

type BoardCardItemProps = MoveMenuProps & {
  error: Error | null;
  onDragStart: () => void;
  onDragEnd: () => void;
};

/** Một ý hoặc một bài. Kéo được bằng chuột, còn bàn phím và điện thoại thì dùng menu. */
export const BoardCardItem = ({ error, onDragStart, onDragEnd, ...menu }: BoardCardItemProps) => (
  <li
    data-card={menu.card.id}
    draggable={!menu.isDisabled}
    onDragStart={(event) => {
      event.dataTransfer.effectAllowed = 'move';
      // Firefox chỉ cho kéo khi có dữ liệu.
      event.dataTransfer.setData('text/plain', menu.card.id);
      onDragStart();
    }}
    onDragEnd={onDragEnd}
    className="grid cursor-grab gap-3 rounded-lg border bg-background p-4 active:cursor-grabbing"
  >
    <CardText card={menu.card} />
    <div className="flex items-center gap-2">
      <CardNote card={menu.card} />
      <MoveMenu {...menu} />
    </div>
    {error && <Problem card={menu.card} error={error} />}
  </li>
);
