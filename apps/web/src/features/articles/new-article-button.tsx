import type { CreateArticleInput } from '@personal-hub/shared';
import { ActionMenu } from '../../components/action-menu.tsx';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu.tsx';
import { messageOf } from '../../services/api-error.ts';
import { POST_TEMPLATES } from './post-templates.ts';
import { useCreateArticle } from './use-create-article.ts';

const BLANK: { name: string; input: CreateArticleInput }[] = [
  { name: 'Post', input: { type: 'post' } },
  { name: 'Note, just a few lines', input: { type: 'note' } },
  { name: 'Project, with a starter outline', input: { type: 'project' } },
];
const FROM_TEMPLATE = POST_TEMPLATES.map(({ name, type, content }) => ({
  name,
  input: { type, content },
}));

export function NewArticleButton() {
  const { mutate, isPending, error } = useCreateArticle();
  const toItem = ({ name, input }: (typeof BLANK)[number]) => (
    <DropdownMenuItem
      key={name}
      onSelect={() => {
        mutate(input);
      }}
    >
      {name}
    </DropdownMenuItem>
  );
  return (
    <div className="flex flex-wrap items-center gap-3">
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      <ActionMenu isDisabled={isPending} trigger={<Button>New post</Button>}>
        {BLANK.map(toItem)}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Start from a template
        </DropdownMenuLabel>
        {FROM_TEMPLATE.map(toItem)}
      </ActionMenu>
    </div>
  );
}
