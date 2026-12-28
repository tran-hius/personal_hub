import { ArrowLeft, Ellipsis } from 'lucide-react';
import { Link } from 'react-router';
import { formatDateTime } from '../../components/format-date.ts';
import { Button } from '../../components/ui/button.tsx';
import { ActionMenu } from '../../components/action-menu.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { askForSocialPost } from '../assistant/ask-for-social-post.ts';
import { downloadArticle } from './file-actions.tsx';
import type { ArticleForm } from './use-article-form.ts';
import type { SaveArticle } from './use-save-article.ts';

type EditorBarProps = {
  form: ArticleForm;
  saving: SaveArticle;
  onImport: () => void;
  onTrash: () => void;
};

function statusText({ article, isDirty }: ArticleForm, isPending: boolean): string {
  if (isPending) return 'Saving...';
  const draft = article.isReady ? 'Ready to publish' : 'Draft';
  const place = article.status === 'published' ? 'Published' : draft;
  return isDirty
    ? `${place}, unsaved changes`
    : `${place}, saved ${formatDateTime(article.updatedAt)}`;
}

/** Thanh trên cùng của trình soạn: trạng thái lưu và các hành động với bài. */
export function EditorBar({ form, saving, onImport, onTrash }: EditorBarProps) {
  const { article, isDirty } = form;
  const { run, isPending } = saving;
  const isPublished = article.status === 'published';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link to="/admin/articles">
          <ArrowLeft /> Posts
        </Link>
      </Button>
      <p role="status" className="mr-auto text-sm text-muted-foreground">
        {statusText(form, isPending)}
      </p>
      <Button
        variant="outline"
        size="sm"
        disabled={!isDirty || isPending}
        title="Ctrl+S"
        onClick={() => {
          run('save');
        }}
      >
        Save
      </Button>
      {!isPublished && (
        <Button
          size="sm"
          disabled={isPending}
          onClick={() => {
            run('publish');
          }}
        >
          Publish
        </Button>
      )}
      <ActionMenu
        isDisabled={isPending}
        trigger={
          <Button variant="ghost" size="icon" aria-label="More actions">
            <Ellipsis />
          </Button>
        }
      >
        {isPublished && (
          <>
            <DropdownMenuItem
              onSelect={() => {
                run(article.pinned ? 'unpin' : 'pin');
              }}
            >
              {article.pinned ? 'Unpin' : 'Pin to top'}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                run('unpublish');
              }}
            >
              Unpublish
            </DropdownMenuItem>
          </>
        )}
        {!isPublished && (
          <DropdownMenuItem
            onSelect={() => {
              run(article.isReady ? 'unmark-ready' : 'mark-ready');
            }}
          >
            {article.isReady ? 'Not ready yet' : 'Mark as ready'}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          onSelect={() => {
            downloadArticle(form);
          }}
        >
          Download as .md
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={askForSocialPost}>Write a social post</DropdownMenuItem>
        <DropdownMenuItem onSelect={onImport}>Import from .md</DropdownMenuItem>
        <DropdownMenuItem className="text-destructive" onSelect={onTrash}>
          Move to trash
        </DropdownMenuItem>
      </ActionMenu>
    </div>
  );
}
