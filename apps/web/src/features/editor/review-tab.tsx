import { SITE_NAME } from '@personal-hub/shared';
import { CircleAlert, CircleCheck, CircleX, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import type { ArticleFields } from './article-fields.ts';
import { reviewArticle, type ReviewLevel } from './review-article.ts';

const LOOKS: Record<ReviewLevel, { label: string; Icon: LucideIcon; className: string }> = {
  error: { label: 'Must fix', Icon: CircleX, className: 'text-destructive' },
  warning: { label: 'Should fix', Icon: CircleAlert, className: 'text-warning' },
  good: { label: 'Good', Icon: CircleCheck, className: 'text-primary' },
};

/** Thẻ hiện ra khi dán link bài vào Facebook, Zalo hay tin nhắn. Mỗi nơi cắt chữ hơi khác nhau. */
const ShareCard = ({ title, excerpt, cover }: ArticleFields) => (
  <figure className="grid gap-2">
    <div className="overflow-hidden rounded-xl border bg-card">
      {cover && <img src={cover.url} alt="" className="aspect-[1.91] w-full object-cover" />}
      <div className="grid gap-1 p-4">
        <p className="text-sm text-muted-foreground">{SITE_NAME}</p>
        <p className="line-clamp-2 font-semibold">{title || 'No title yet'}</p>
        <p className="line-clamp-2 text-sm text-muted-foreground">{excerpt}</p>
      </div>
    </div>
    <figcaption className="text-sm text-muted-foreground">
      How the link looks when shared
    </figcaption>
  </figure>
);

export function ReviewTab({ fields }: { fields: ArticleFields }) {
  const { items, words, minutes } = useMemo(() => reviewArticle(fields), [fields]);
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <section className="grid content-start gap-4">
        <p>
          {words.toLocaleString('en-GB')} {words === 1 ? 'word' : 'words'}, about {minutes} min to
          read.
        </p>
        <ul className="grid gap-3">
          {items.map(({ level, text }) => {
            const { label, Icon, className } = LOOKS[level];
            return (
              <li key={text} className="flex gap-3">
                <Icon className={`mt-0.5 size-5 shrink-0 ${className}`} aria-label={label} />
                {text}
              </li>
            );
          })}
        </ul>
      </section>
      <ShareCard {...fields} />
    </div>
  );
}
