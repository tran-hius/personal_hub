import { Info, Lightbulb, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Kind = 'note' | 'tip' | 'warning';
const CALLOUTS: Record<Kind, { label: string; Icon: LucideIcon }> = {
  note: { label: 'Note', Icon: Info },
  tip: { label: 'Tip', Icon: Lightbulb },
  warning: { label: 'Warning', Icon: TriangleAlert },
};
const isKind = (value: string | null): value is Kind => value !== null && value in CALLOUTS;

type CalloutProps = { kind: string | null; title: string | null; children: ReactNode };

/** Hộp ghi chú, hoặc nhóm thẻ so sánh khi `kind` là `cards`. */
export function Callout({ kind, title, children }: CalloutProps) {
  if (kind === 'cards') return <div className="article-cards">{children}</div>;
  const { label, Icon } = CALLOUTS[isKind(kind) ? kind : 'note'];
  return (
    <aside className="callout" data-kind={kind}>
      <p className="callout-title">
        <Icon aria-hidden="true" /> {title || label}
      </p>
      {children}
    </aside>
  );
}

/** Tên hiện trên khối. Không có trong bảng thì dùng luôn tên ngôn ngữ người viết ghi. */
const LANGUAGE_NAMES: Record<string, string> = {
  prompt: 'Prompt',
  js: 'JavaScript',
  ts: 'TypeScript',
  python: 'Python',
  bash: 'Command line',
  sh: 'Command line',
};

type CodeFrameProps = { language: string | null; title: string | null; children: ReactNode };

/** Khối code hoặc prompt, có tên và nút Chép. Prompt là văn xuôi nên tự xuống dòng. */
export const CodeFrame = ({ language, title, children }: CodeFrameProps) => (
  <div className="code-block" data-prompt={language === 'prompt' || undefined}>
    <div className="code-head">
      <span>{title ?? LANGUAGE_NAMES[language ?? ''] ?? language ?? 'Code'}</span>
      <button type="button" data-copy>
        <span data-copy-label aria-live="polite">
          Copy
        </span>
      </button>
    </div>
    <pre tabIndex={0}>{children}</pre>
  </div>
);

export const CaptionedImage = ({ caption, children }: { caption: string; children: ReactNode }) => (
  <figure>
    {children}
    <figcaption>{caption}</figcaption>
  </figure>
);
