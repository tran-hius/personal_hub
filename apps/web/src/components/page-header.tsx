import type { ReactNode } from 'react';

type PageHeaderProps = { title: string; note?: ReactNode; children?: ReactNode };

export const PageHeader = ({ title, note, children }: PageHeaderProps) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div className="grid gap-1">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {note && <p className="text-muted-foreground">{note}</p>}
    </div>
    {children}
  </header>
);
