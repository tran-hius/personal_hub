import type { AdminSeries } from '@personal-hub/shared';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { titleOf } from '../articles/title-of.ts';

type SeriesArticle = AdminSeries['articles'][number];

const noteOf = ({ status, inTrash }: SeriesArticle) => {
  if (inTrash) return 'In trash';
  return status === 'draft' ? 'Draft, not visible to readers' : null;
};

type RowProps = {
  article: SeriesArticle;
  position: number;
  isLast: boolean;
  isBusy: boolean;
  onMove: (step: 1 | -1) => void;
  onRemove: () => void;
};

function ArticleRow({ article, position, isLast, isBusy, onMove, onRemove }: RowProps) {
  const title = titleOf(article);
  const note = noteOf(article);
  return (
    <li className="flex items-center gap-3 border-b py-2 last:border-b-0">
      <span className="w-6 shrink-0 text-right text-muted-foreground tabular-nums">{position}</span>
      <div className="min-w-0 flex-1">
        <Link to={`/admin/articles/${article.id}`} className="wrap-anywhere hover:underline">
          {title}
        </Link>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      <div className="flex shrink-0">
        <Button
          variant="ghost"
          size="icon"
          disabled={position === 1 || isBusy}
          aria-label={`Move ${title} up`}
          onClick={() => {
            onMove(-1);
          }}
        >
          <ArrowUp />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={isLast || isBusy}
          aria-label={`Move ${title} down`}
          onClick={() => {
            onMove(1);
          }}
        >
          <ArrowDown />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={isBusy}
          aria-label={`Remove ${title} from the series`}
          onClick={onRemove}
        >
          <X />
        </Button>
      </div>
    </li>
  );
}

type SeriesArticlesProps = {
  articles: SeriesArticle[];
  isBusy: boolean;
  /** Nhận toàn bộ mã bài theo thứ tự mới. */
  onChange: (articleIds: string[]) => void;
};

/** Các bài của một chuỗi, theo thứ tự người đọc sẽ đi qua. */
export function SeriesArticles({ articles, isBusy, onChange }: SeriesArticlesProps) {
  const ids = articles.map(({ id }) => id);
  const [moved, setMoved] = useState('');
  const swap = (index: number, step: 1 | -1) => {
    const first = Math.min(index, index + step);
    onChange(ids.toSpliced(first, 2, ...ids.slice(first, first + 2).reverse()));
    const article = articles[index];
    if (article) setMoved(`Moved ${titleOf(article)} to position ${index + step + 1}`);
  };
  if (articles.length === 0)
    return <p className="text-muted-foreground">This series has no posts yet.</p>;
  return (
    <>
      <p role="status" className="sr-only">
        {moved}
      </p>
      <ol>
        {articles.map((article, index) => (
          <ArticleRow
            key={article.id}
            article={article}
            position={index + 1}
            isLast={index === articles.length - 1}
            isBusy={isBusy}
            onMove={(step) => {
              swap(index, step);
            }}
            onRemove={() => {
              onChange(ids.toSpliced(index, 1));
            }}
          />
        ))}
      </ol>
    </>
  );
}
