import type { Snapshot } from '@personal-hub/shared';
import { useLoaderData } from 'react-router';
import { ArticleHtml } from '../../features/markdown/article-html.tsx';
import { renderArticle, withAnchorPrefix } from '../../features/markdown/render-article.server.tsx';
import { ArticleMeta } from '../../features/site/article-meta.tsx';
import { pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { SectionLink } from '../../features/site/section-link.tsx';
import { notesOf, toCard } from '../../features/site/site-data.server.ts';
import { sitePaths } from '../../features/site/site-paths.ts';
import { rememberByInput } from '../../services/remember.ts';
import { loadSnapshot } from '../../services/snapshot.server.ts';

const toNotes = rememberByInput((snapshot: Snapshot) =>
  notesOf(snapshot).map((note) => ({
    ...toCard(note),
    html: withAnchorPrefix(
      renderArticle(note.content, note.references, snapshot.glossary),
      note.slug,
    ),
  })),
);

export const loader = async () => toNotes(await loadSnapshot());

export const meta = () =>
  pageMeta({
    path: sitePaths.notes,
    title: 'Notes',
    description: 'Short notes on what I am learning and trying.',
  });

/** Ghi chú ngắn nên hiện luôn cả nội dung, không phải bấm vào từng cái. */
export default function NotesPage() {
  const notes = useLoaderData<typeof loader>();
  return (
    <div className="mx-auto max-w-[44rem]">
      <PageTitle title="Notes">Small things I learned, before they become a post.</PageTitle>
      {notes.length === 0 && <p>No notes yet.</p>}
      <ul>
        {notes.map((note) => (
          <li key={note.slug} className="border-t py-8">
            <article aria-label={note.title} className="grid grid-cols-1 gap-3">
              <ArticleMeta article={note} />
              <ArticleHtml html={note.html} />
              <p>
                <SectionLink to={sitePaths.article(note.slug)}>
                  Link to this note<span className="sr-only">: {note.title}</span>
                </SectionLink>
              </p>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
