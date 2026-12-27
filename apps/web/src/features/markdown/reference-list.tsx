import type { Reference } from '@personal-hub/shared';
import { ArticleLink } from './article-elements.tsx';
import { referenceAnchor } from './references.ts';

function ReferenceItem({ reference }: { reference: Reference }) {
  const { title, authors, url, publisher, publishedDate, accessedDate, note } = reference;
  const facts = [authors, publisher, publishedDate].filter(Boolean).join(', ');
  return (
    <>
      {url ? <ArticleLink href={url}>{title}</ArticleLink> : title}
      {facts && `. ${facts}`}
      {accessedDate && `. Accessed ${accessedDate}`}
      {note && `. ${note}`}
    </>
  );
}

/** Danh sách nguồn ở cuối bài. Số của `ol` trùng với số trong trích dẫn vì cùng một thứ tự. */
export function ReferenceList({ references }: { references: Reference[] }) {
  if (references.length === 0) return null;
  return (
    <section>
      <h2>Sources</h2>
      <ol className="text-[0.95em]">
        {references.map((reference) => (
          <li key={reference.key} id={referenceAnchor(reference.key)} className="scroll-mt-6">
            <ReferenceItem reference={reference} />
          </li>
        ))}
      </ol>
    </section>
  );
}
