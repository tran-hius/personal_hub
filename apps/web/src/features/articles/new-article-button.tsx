import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { ActionMenu } from '../../components/action-menu.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { messageOf } from '../../services/api-error.ts';
import { useCreateArticle } from './use-create-article.ts';

export function NewArticleButton() {
  const { mutate, isPending, error } = useCreateArticle();
  return (
    <div className="flex flex-wrap items-center gap-3">
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      <ActionMenu isDisabled={isPending} trigger={<Button>New post</Button>}>
        <DropdownMenuItem
          onSelect={() => {
            mutate('post');
          }}
        >
          Post
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            mutate('project');
          }}
        >
          Project, with a starter outline
        </DropdownMenuItem>
      </ActionMenu>
    </div>
  );
}
