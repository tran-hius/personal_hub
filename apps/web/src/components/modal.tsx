import { useRef, type ComponentProps, type ReactNode } from 'react';
import { isFocusLost, restoreFocus } from './focus.ts';
import { cn } from './ui/cn.ts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.tsx';

type ModalProps = {
  open: boolean;
  /** Bỏ trống thì không đóng được, dùng khi bắt buộc phải chọn. */
  onClose?: (() => void) | undefined;
  /** Hộp rộng cho nội dung nhiều chữ như bảng so sánh. */
  isWide?: boolean;
  title: string;
  description?: ReactNode;
  children: ReactNode;
};
type FocusHandlers = Pick<
  ComponentProps<typeof DialogContent>,
  'onOpenAutoFocus' | 'onCloseAutoFocus'
>;

/** Mở từ một mục của menu thì mục đó sắp biến mất, nên chỗ cần nhớ là nút mở menu. */
function findOpener(): Element | null {
  const menu = document.activeElement?.closest('[role=menu]');
  if (!menu) return document.activeElement;
  return document.getElementById(menu.getAttribute('aria-labelledby') ?? '');
}

/**
 * Đóng hộp thoại thì bàn phím trở lại nút đã mở nó. Radix chỉ tự làm khi dùng nút mở của Radix,
 * còn ở đây hộp thoại được mở từ code.
 */
function useReturnFocus(): FocusHandlers {
  const opener = useRef<Element | null>(null);
  return {
    onOpenAutoFocus: () => {
      opener.current = findOpener();
    },
    onCloseAutoFocus: (event) => {
      event.preventDefault();
      // Việc vừa làm trong hộp đã đặt con trỏ chỗ khác, ví dụ vào đoạn vừa thay, thì để yên ở đó.
      if (isFocusLost()) restoreFocus(opener.current);
    },
  };
}

/** Hộp thoại mở từ code, ghép từ Dialog của shadcn. */
export function Modal(props: ModalProps) {
  const { open, onClose, isWide = false, title, description, children } = props;
  const focusHandlers = useReturnFocus();
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose?.()}>
      <DialogContent
        showCloseButton={onClose !== undefined}
        className={cn(
          'max-h-[90dvh] grid-cols-1 overflow-y-auto bg-popover',
          isWide && 'sm:max-w-4xl',
        )}
        {...focusHandlers}
        {...(!description && { 'aria-describedby': undefined })}
      >
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-xl leading-snug">{title}</DialogTitle>
          {description && (
            <DialogDescription asChild>
              <div className="grid gap-2 text-base">{description}</div>
            </DialogDescription>
          )}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export const ModalActions = ({ children }: { children: ReactNode }) => (
  <DialogFooter className="flex-row flex-wrap justify-end">{children}</DialogFooter>
);
