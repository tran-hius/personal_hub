import type { ReactNode } from 'react';

type PageTitleProps = { title: string; children?: ReactNode };

/** Tiêu đề của một trang danh sách, kèm lời giới thiệu ngắn nếu có. */
export const PageTitle = ({ title, children }: PageTitleProps) => (
  <div className="mb-10 grid grid-cols-1 gap-3">
    <h1 className="text-4xl leading-tight wrap-anywhere sm:text-5xl sm:leading-tight">{title}</h1>
    {children && (
      <div className="max-w-[65ch] text-lg wrap-anywhere text-muted-foreground">{children}</div>
    )}
  </div>
);
