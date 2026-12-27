import { ChevronDown } from 'lucide-react';
import { cn } from '../../components/ui/cn.ts';
import type { TocItem } from '../markdown/headings.ts';
import { useActiveHeading } from './use-active-heading.ts';

type LinksProps = { items: TocItem[]; active: string | null };

const TocLinks = ({ items, active }: LinksProps) => (
  <ul>
    {items.map(({ id, text, isSub }) => (
      <li key={id}>
        <a
          href={`#${id}`}
          aria-current={id === active ? 'location' : undefined}
          className={cn(
            'block border-l py-1.5 pl-4 text-sm leading-snug wrap-anywhere text-muted-foreground hover:text-foreground aria-[current=location]:border-primary aria-[current=location]:text-foreground',
            isSub && 'pl-8',
          )}
        >
          {text}
        </a>
      </li>
    ))}
  </ul>
);

/** Màn hình rộng: mục lục đứng yên bên cạnh bài. Màn hình hẹp: một dòng bấm để mở ra. */
export function TableOfContents({ items }: { items: TocItem[] }) {
  const active = useActiveHeading(items.map(({ id }) => id));
  return (
    <>
      <nav
        aria-label="Table of contents"
        className="sticky top-8 hidden max-h-[calc(100dvh-4rem)] self-start overflow-y-auto xl:block"
      >
        <p className="mb-3 font-serif text-lg font-semibold">In this post</p>
        <TocLinks items={items} active={active} />
      </nav>
      <details className="group mb-10 rounded-xl border bg-card xl:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 font-semibold [&::-webkit-details-marker]:hidden">
          Table of contents
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-5 pb-5">
          <TocLinks items={items} active={active} />
        </div>
      </details>
    </>
  );
}
