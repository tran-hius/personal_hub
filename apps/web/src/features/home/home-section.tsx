import type { ReactNode } from 'react';

type HomeSectionProps = { title: string; action?: ReactNode; children: ReactNode };

/** Một mục của trang chủ, bên dưới cảnh mở đầu. */
export const HomeSection = ({ title, action, children }: HomeSectionProps) => (
  <section className="scroll-reveal">
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h2 className="text-3xl sm:text-4xl">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);
