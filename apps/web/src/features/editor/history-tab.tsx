import type { RevisionItem } from '@personal-hub/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { formatDateTime } from '../../components/format-date.ts';
import { QueryState } from '../../components/query-state.tsx';
import { Button } from '../../components/ui/button.tsx';
import { cn } from '../../components/ui/cn.ts';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { articlesApi } from '../../services/articles-api.ts';
import { hasChanges } from './field-changes.ts';
import { diffLines, type DiffLine } from './line-diff.ts';
import type { ArticleText } from './markdown-file.ts';
import type { ArticleForm } from './use-article-form.ts';

const LINE_LOOKS: Record<DiffLine['kind'], { sign: string; className: string }> = {
  same: { sign: ' ', className: 'text-muted-foreground' },
  added: { sign: '+', className: 'bg-primary/15' },
  removed: { sign: '-', className: 'bg-destructive/15' },
};

/** Những gì sẽ đổi nếu mở lại bản cũ: dòng `+` sẽ trở lại, dòng `-` sẽ mất. */
const Difference = ({ from, to }: { from: string; to: string }) => (
  <pre
    tabIndex={0}
    aria-label="Differences from the current post"
    className="max-h-[50dvh] overflow-auto rounded-md border bg-background p-3 font-mono text-xs leading-relaxed"
  >
    {diffLines(from, to).map(({ kind, text }, index) => (
      <span
        key={index}
        className={cn('block wrap-anywhere whitespace-pre-wrap', LINE_LOOKS[kind].className)}
      >
        {LINE_LOOKS[kind].sign} {text}
      </span>
    ))}
  </pre>
);

/** Mở lại bản cũ cũng thay các phần này, nên phải nói trước. */
function OtherChanges({ fields, revision }: { fields: ArticleText; revision: ArticleText }) {
  const { title, excerpt, references } = revision;
  const hasOtherReferences = hasChanges({ references: fields.references }, { references });
  return (
    <ul className="grid gap-1 text-sm">
      {title !== fields.title && <li>Title then: {title || 'empty'}</li>}
      {excerpt !== fields.excerpt && <li>Excerpt then: {excerpt || 'empty'}</li>}
      {hasOtherReferences && <li>Sources then: {references.length}</li>}
    </ul>
  );
}

type RevisionDialogProps = {
  form: ArticleForm;
  item: RevisionItem;
  onRestore: (text: ArticleText) => void;
  onClose: () => void;
};

function RevisionDialog({ form, item, onRestore, onClose }: RevisionDialogProps) {
  const { article, fields, isDirty } = form;
  const query = useQuery({
    queryKey: ['revision', article.id, item.id],
    queryFn: () => articlesApi.revision(article.id, item.id),
    staleTime: Infinity,
  });
  return (
    <Modal
      open
      onClose={onClose}
      isWide
      title={`Version from ${formatDateTime(item.savedAt)}`}
      description="Lines marked + come back, lines marked - go away. Reopening doesn't save anything, so you can check first."
    >
      <QueryState query={query}>
        {(revision) => (
          <>
            <OtherChanges fields={fields} revision={revision} />
            <Difference from={fields.content} to={revision.content} />
            <ModalActions>
              {isDirty && (
                <p className="mr-auto self-center text-sm text-warning">
                  Save your current work first so you don't lose it.
                </p>
              )}
              <Button
                disabled={isDirty}
                onClick={() => {
                  onRestore(revision);
                }}
              >
                Reopen this version
              </Button>
            </ModalActions>
          </>
        )}
      </QueryState>
    </Modal>
  );
}

type HistoryTabProps = { form: ArticleForm; onRestore: (text: ArticleText) => void };

/** Các bản cũ của bài, tối đa 30 bản. */
export function HistoryTab({ form, onRestore }: HistoryTabProps) {
  const { id, version } = form.article;
  const [opened, setOpened] = useState<RevisionItem | null>(null);
  const query = useQuery({
    queryKey: ['revisions', id, version],
    queryFn: () => articlesApi.revisions(id),
  });
  return (
    <div className="grid max-w-3xl gap-4">
      <p className="text-muted-foreground">
        Each time you save, the previous version is kept. Up to 30 versions: the latest 10 are all
        kept, older ones are thinned out.
      </p>
      <QueryState query={query}>
        {(revisions) =>
          revisions.length === 0 ? (
            <p>No earlier versions yet.</p>
          ) : (
            <ul className="border-t">
              {revisions.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-3 border-b py-3">
                  <span className="tabular-nums">{formatDateTime(item.savedAt)}</span>
                  <span className="mr-auto min-w-0 wrap-anywhere text-muted-foreground">
                    {item.title}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setOpened(item);
                    }}
                  >
                    Compare
                  </Button>
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      {opened && (
        <RevisionDialog
          form={form}
          item={opened}
          onRestore={(text) => {
            setOpened(null);
            onRestore(text);
          }}
          onClose={() => {
            setOpened(null);
          }}
        />
      )}
    </div>
  );
}
