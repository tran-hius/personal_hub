import type { ArticleListItem } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { Ellipsis } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { formatDateTime } from '../../components/format-date.ts';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Dot } from '../../components/dot.tsx';
import { ActionMenu } from '../../components/action-menu.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { isApiError, messageOf } from '../../services/api-error.ts';
import { articlesApi, type ArticleAction } from '../../services/articles-api.ts';
import { ARTICLE_TYPE_LABELS } from './article-types.ts';
import { StatusLabel } from './status-label.tsx';
import { titleOf } from './title-of.ts';
import { useRefreshArticles } from './use-refresh-articles.ts';
import { TrashDialog } from './trash-dialog.tsx';

const ACTION_LABELS: Record<ArticleAction, string> = {
  publish: 'Publish',
  unpublish: 'Unpublish',
  pin: 'Pin to top',
  unpin: 'Unpin',
  'mark-ready': 'Mark as ready',
  'unmark-ready': 'Not ready yet',
};

const actionsFor = ({ status, pinned, isReady }: ArticleListItem): ArticleAction[] =>
  status === 'draft'
    ? ['publish', isReady ? 'unmark-ready' : 'mark-ready']
    : [pinned ? 'unpin' : 'pin', 'unpublish'];

type Colors = ReadonlyMap<string, string>;

const TopicNames = ({ topics, colors }: { topics: ArticleListItem['topics']; colors: Colors }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
    {topics.map(({ id, name }) => (
      <li key={id} className="flex items-center gap-2">
        <Dot color={colors.get(id)} /> {name}
      </li>
    ))}
  </ul>
);

/** Bài chưa đủ điều kiện đăng thì mở trình soạn, vì ở đó chỉ rõ được từng chỗ cần sửa. */
function ActionProblem({ error, articleId }: { error: unknown; articleId: string }) {
  return (
    <Notice tone="error" className="mt-2">
      {messageOf(error)}{' '}
      {isApiError(error, 'ARTICLE_NOT_PUBLISHABLE') && (
        <Link to={`/admin/articles/${articleId}`} className="underline">
          Open the post and select Publish to see what needs fixing.
        </Link>
      )}
    </Notice>
  );
}

type ArticleMenuProps = {
  article: ArticleListItem;
  isPending: boolean;
  onAct: (action: ArticleAction) => void;
};

function ArticleMenu({ article, isPending, onAct }: ArticleMenuProps) {
  const [isTrashing, setIsTrashing] = useState(false);
  return (
    <>
      <ActionMenu
        isDisabled={isPending}
        trigger={
          <Button variant="ghost" size="icon" aria-label={`Actions for ${titleOf(article)}`}>
            <Ellipsis />
          </Button>
        }
      >
        {actionsFor(article).map((action) => (
          <DropdownMenuItem
            key={action}
            onSelect={() => {
              onAct(action);
            }}
          >
            {ACTION_LABELS[action]}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem
          className="text-destructive"
          onSelect={() => {
            setIsTrashing(true);
          }}
        >
          Move to trash
        </DropdownMenuItem>
      </ActionMenu>
      {isTrashing && (
        <TrashDialog
          article={article}
          onClose={() => {
            setIsTrashing(false);
          }}
        />
      )}
    </>
  );
}

export function ArticleRow({ article, colors }: { article: ArticleListItem; colors: Colors }) {
  const refreshArticles = useRefreshArticles();
  const { mutate, isPending, error } = useMutation({
    mutationFn: (action: ArticleAction) => articlesApi.act(article, action),
    onSuccess: refreshArticles,
    onError: () => {
      void refreshArticles();
    },
  });
  const updatedAt = <time dateTime={article.updatedAt}>{formatDateTime(article.updatedAt)}</time>;
  return (
    <tr className="border-b last:border-b-0">
      <td className="py-3 pr-4">
        <Link
          to={`/admin/articles/${article.id}`}
          className="font-serif text-lg font-semibold wrap-anywhere underline-offset-4 hover:underline"
        >
          {titleOf(article)}
        </Link>
        {article.type !== 'post' && (
          <span className="ml-3 text-sm text-muted-foreground">
            {ARTICLE_TYPE_LABELS[article.type]}
          </span>
        )}
        <div className="flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground md:hidden">
          <StatusLabel {...article} />
          {updatedAt}
        </div>
        {error && <ActionProblem error={error} articleId={article.id} />}
      </td>
      <td className="py-3 pr-4 max-md:hidden">
        <StatusLabel {...article} />
      </td>
      <td className="py-3 pr-4 max-md:hidden">
        <TopicNames topics={article.topics} colors={colors} />
      </td>
      <td className="py-3 pr-4 text-sm whitespace-nowrap text-muted-foreground tabular-nums max-md:hidden">
        {updatedAt}
      </td>
      <td className="py-3 text-right">
        <ArticleMenu article={article} isPending={isPending} onAct={mutate} />
      </td>
    </tr>
  );
}
