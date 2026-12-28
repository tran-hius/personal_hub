import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { articlesApi } from '../../services/articles-api.ts';
import { ideasApi } from '../../services/ideas-api.ts';
import { useRefreshArticles } from '../articles/use-refresh-articles.ts';
import { ideasKey } from '../ideas/use-ideas.ts';
import {
  COLUMN_NAMES,
  nameOf,
  targetOf,
  type BoardCard,
  type ColumnId,
  type Move,
} from './columns.ts';

export type CardMove = { card: BoardCard; move: Move };

/** Chuyển một thẻ sang cột khác. Đợi danh sách mới rồi mới xong, để thẻ không nhảy về chỗ cũ. */
function useMoving() {
  const queryClient = useQueryClient();
  const refreshArticles = useRefreshArticles();
  return useMutation({
    mutationFn: async ({ card, move }: CardMove) => {
      // Ý thành bài thì có mã mới.
      if (card.kind === 'idea') return (await ideasApi.toDraft(card.id)).id;
      if (move !== 'to-draft') await articlesApi.act(card.article, move);
      return card.id;
    },
    onSettled: () =>
      Promise.all([refreshArticles(), queryClient.invalidateQueries({ queryKey: ideasKey })]),
  });
}

type Moved = { id: string; column: ColumnId; message: string };

/** Người dùng đã đi làm việc khác, ví dụ đang gõ ở ô tìm kiếm, thì không kéo bàn phím về đây. */
const isIdle = () =>
  !document.activeElement?.matches('a, button, input, textarea, [role=dialog] *');

/**
 * Thẻ sang cột khác là một thẻ mới dựng. Đưa bàn phím theo nó, để đi tiếp từ chỗ đang làm.
 * Danh sách mới có thể hiện ra sau khi việc đã xong, nên xem lại ở mỗi lần vẽ cho tới khi thấy thẻ.
 */
function useFollowCard(moved: Moved | null): void {
  const followed = useRef<Moved | null>(null);
  useEffect(() => {
    if (!moved || followed.current === moved) return;
    const card = `[data-column="${moved.column}"] [data-card="${moved.id}"] button`;
    const button = document.querySelector<HTMLElement>(card);
    if (!button) return;
    followed.current = moved;
    if (isIdle()) button.focus();
  });
}

/** Chuyển thẻ, rồi đưa bàn phím theo và có một câu cho trình đọc màn hình. */
export function useMoveCard() {
  const [moved, setMoved] = useState<Moved | null>(null);
  const { mutate, isPending, error, variables } = useMoving();
  useFollowCard(moved);
  const start = (request: CardMove, onSettled?: () => void) => {
    const column = targetOf(request.move);
    const message = `${nameOf(request.card)} moved to ${COLUMN_NAMES[column]}.`;
    mutate(request, {
      onSuccess: (id) => {
        setMoved({ id, column, message });
      },
      ...(onSettled && { onSettled }),
    });
  };
  const errorOf = (card: BoardCard) => (variables?.card.id === card.id ? error : null);
  return { start, isPending, errorOf, message: moved?.message ?? '' };
}
