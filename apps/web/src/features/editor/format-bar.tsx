import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListTodo,
  Plus,
  Quote,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '../../components/ui/button.tsx';
import { ActionMenu } from '../../components/action-menu.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import * as commands from './markdown-commands.ts';

const FORMATS: { label: string; Icon: LucideIcon; command: commands.EditorCommand }[] = [
  { label: 'Heading', Icon: Heading2, command: commands.HEADING_2 },
  { label: 'Subheading', Icon: Heading3, command: commands.HEADING_3 },
  { label: 'Bold (Ctrl+B)', Icon: Bold, command: commands.BOLD },
  { label: 'Italic (Ctrl+I)', Icon: Italic, command: commands.ITALIC },
  { label: 'Link', Icon: Link2, command: commands.LINK },
  { label: 'Inline code', Icon: Code, command: commands.INLINE_CODE },
  { label: 'Quote', Icon: Quote, command: commands.QUOTE },
  { label: 'List', Icon: List, command: commands.BULLETS },
  { label: 'Checklist', Icon: ListTodo, command: commands.CHECKLIST },
];
const BLOCKS = [
  { label: 'Callout', command: commands.CALLOUT },
  { label: 'Comparison cards', command: commands.CARDS },
  { label: 'Copyable prompt', command: commands.PROMPT_BLOCK },
  { label: 'Code block', command: commands.CODE_BLOCK },
  { label: 'Formula', command: commands.FORMULA },
  { label: 'Table', command: commands.TABLE },
  { label: 'Diagram', command: commands.DIAGRAM },
];

/** Các nút định dạng Markdown. Bấm lần nữa thì bỏ định dạng. */
export const FormatBar = ({ onRun }: { onRun: (command: commands.EditorCommand) => void }) => (
  <div
    role="toolbar"
    aria-label="Formatting"
    className="flex flex-wrap items-center gap-0.5 border-b px-2 py-1"
  >
    {FORMATS.map(({ label, Icon, command }) => (
      <Button
        key={label}
        variant="ghost"
        className="size-8 p-0"
        aria-label={label}
        title={label}
        onClick={() => {
          onRun(command);
        }}
      >
        <Icon />
      </Button>
    ))}
    <ActionMenu
      trigger={
        <Button variant="ghost" className="h-8 px-2">
          <Plus /> Insert
        </Button>
      }
    >
      {BLOCKS.map(({ label, command }) => (
        <DropdownMenuItem
          key={label}
          onSelect={() => {
            // Đợi menu đóng hẳn, vì menu trả bàn phím về nút Chèn.
            requestAnimationFrame(() => {
              onRun(command);
            });
          }}
        >
          {label}
        </DropdownMenuItem>
      ))}
    </ActionMenu>
  </div>
);
