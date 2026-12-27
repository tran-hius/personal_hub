import type { ReactNode } from 'react';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from './ui/card.tsx';
import { cn } from './ui/cn.ts';

type PanelProps = {
  title?: string;
  /** Nút hoặc link nằm cùng hàng với tiêu đề. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Một khung nội dung có tiêu đề, ghép từ Card của shadcn. */
export const Panel = ({ title, action, className, children }: PanelProps) => (
  <Card className="min-w-0 gap-4 py-5" role={title ? 'region' : undefined} aria-label={title}>
    {title && (
      <CardHeader className="items-center gap-3 px-5">
        <CardTitle>
          <h2 className="text-xl">{title}</h2>
        </CardTitle>
        {action && <CardAction className="self-center">{action}</CardAction>}
      </CardHeader>
    )}
    <CardContent className={cn('min-w-0 px-5', className)}>{children}</CardContent>
  </Card>
);
