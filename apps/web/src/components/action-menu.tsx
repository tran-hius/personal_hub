import type { ReactNode } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/dropdown-menu.tsx';

type ActionMenuProps = { trigger: ReactNode; isDisabled?: boolean; children: ReactNode };

/** Nút mở ra một danh sách việc. Các mục bên trong là `DropdownMenuItem` của shadcn. */
export const ActionMenu = ({ trigger, isDisabled = false, children }: ActionMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild disabled={isDisabled}>
      {trigger}
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="min-w-48">
      {children}
    </DropdownMenuContent>
  </DropdownMenu>
);
