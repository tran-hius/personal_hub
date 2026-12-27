import { Check, Link2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { ArticleList } from './article-list.tsx';
import type { ArticleCardData } from './site-data.server.ts';
import { sitePaths } from './site-paths.ts';

type CopyState = 'idle' | 'copied' | 'failed';
const COPY_LABELS: Record<CopyState, string> = {
  idle: 'Copy link',
  copied: 'Link copied',
  failed: "Couldn't copy, use the address bar instead",
};

function CopyLinkButton() {
  const [state, setState] = useState<CopyState>('idle');
  const copy = () => {
    const { origin, pathname } = window.location;
    navigator.clipboard.writeText(origin + pathname).then(
      () => {
        setState('copied');
      },
      () => {
        setState('failed');
      },
    );
  };
  return (
    <Button variant="outline" onClick={copy}>
      {state === 'copied' ? <Check /> : <Link2 />}
      <span aria-live="polite">{COPY_LABELS[state]}</span>
    </Button>
  );
}

type ArticleEndProps = { intro: string; hasAbout: boolean; related: ArticleCardData[] };

/** Hết bài: người viết là ai, chép link để gửi bạn bè, và bài nên đọc tiếp. */
export const ArticleEnd = ({ intro, hasAbout, related }: ArticleEndProps) => (
  <footer className="mt-14 grid grid-cols-1 gap-14 border-t pt-8">
    <div className="grid justify-items-start gap-5">
      {intro && (
        <p className="max-w-[60ch] wrap-anywhere whitespace-pre-line text-muted-foreground">
          {intro}{' '}
          {hasAbout && (
            <Link to={sitePaths.about} className="text-link hover:underline">
              More about me
            </Link>
          )}
        </p>
      )}
      <CopyLinkButton />
    </div>
    {related.length > 0 && (
      <section>
        <h2 className="mb-6 text-2xl">Read next</h2>
        <ArticleList articles={related} heading="h3" />
      </section>
    )}
  </footer>
);
