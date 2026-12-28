import type { ArticleListItem, Idea } from '@personal-hub/shared';
import type { ArticleAction } from '../../services/articles-api.ts';
import { titleOf } from '../articles/title-of.ts';

export type ColumnId = 'ideas' | 'writing' | 'ready' | 'published';
export type BoardCard =
  | { kind: 'idea'; column: 'ideas'; id: string; idea: Idea }
  | { kind: 'article'; column: Exclude<ColumnId, 'ideas'>; id: string; article: ArticleListItem };
export const nameOf = (card: BoardCard) =>
  card.kind === 'idea' ? (card.idea.text.split('\n')[0] ?? '') : titleOf(card.article);

/** Việc phải làm để thẻ sang được cột khác. */
export type Move = 'to-draft' | ArticleAction;

export const COLUMN_NAMES: Record<ColumnId, string> = {
  ideas: 'Ideas',
  writing: 'Writing',
  ready: 'Ready to publish',
  published: 'Published',
};
export const COLUMNS = Object.keys(COLUMN_NAMES) as ColumnId[];

/** Cột không có ở đây là không chuyển thẳng tới được. */
const MOVES: Record<ColumnId, Partial<Record<ColumnId, Move>>> = {
  ideas: { writing: 'to-draft' },
  writing: { ready: 'mark-ready', published: 'publish' },
  ready: { writing: 'unmark-ready', published: 'publish' },
  published: { writing: 'unpublish' },
};
export const moveBetween = (from: ColumnId, to: ColumnId): Move | undefined => MOVES[from][to];

/** Cột mà thẻ tới sau khi làm việc đó. */
export const targetOf = (move: Move): ColumnId => {
  if (move === 'publish') return 'published';
  return move === 'mark-ready' ? 'ready' : 'writing';
};

/** Người đọc thấy ngay, nên phải hỏi lại trước. */
export const isPublicMove = (move: Move): move is 'publish' | 'unpublish' =>
  move === 'publish' || move === 'unpublish';

const columnOf = ({ status, isReady }: ArticleListItem) => {
  if (status === 'published') return 'published';
  return isReady ? 'ready' : 'writing';
};

const newestFirst = (a: BoardCard, b: BoardCard) =>
  a.kind === 'article' && b.kind === 'article' && a.column === 'published'
    ? (b.article.publishedAt ?? '').localeCompare(a.article.publishedAt ?? '')
    : 0;

export function cardsByColumn(ideas: Idea[], articles: ArticleListItem[]) {
  const cards: BoardCard[] = [
    ...ideas.map((idea) => ({ kind: 'idea', column: 'ideas', id: idea.id, idea }) as const),
    ...articles.map(
      (article) =>
        ({ kind: 'article', column: columnOf(article), id: article.id, article }) as const,
    ),
  ];
  return (column: ColumnId) => cards.filter((card) => card.column === column).sort(newestFirst);
}
