import type { ReactNode } from 'react';
import { cn } from './ui/cn.ts';

type NoticeProps = { tone?: 'info' | 'error'; className?: string; children: ReactNode };

/** Thông báo nằm ngay trong trang. Lỗi thì trình đọc màn hình đọc lên ngay. */
export const Notice = ({ tone = 'info', className, children }: NoticeProps) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    className={cn(
      'border-l-2 py-1 pl-4 text-sm',
      tone === 'error' ? 'border-destructive text-destructive' : 'border-foreground',
      className,
    )}
  >
    {children}
  </div>
);
