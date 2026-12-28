import { adminMeta } from '../../components/admin-meta.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { Panel } from '../../components/panel.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { IdeaRow } from '../../features/ideas/idea-row.tsx';
import { NewIdeaForm } from '../../features/ideas/new-idea-form.tsx';
import { useIdeas } from '../../features/ideas/use-ideas.ts';

export const meta = adminMeta('Ideas');

export default function IdeasPage() {
  const query = useIdeas();
  return (
    <div className="grid max-w-3xl gap-5">
      <PageHeader title="Ideas" note="Things to write about later. Only you can see them." />
      <Panel>
        <NewIdeaForm />
      </Panel>
      <Panel title="Saved ideas">
        <QueryState query={query}>
          {(ideas) =>
            ideas.length === 0 ? (
              <p className="text-muted-foreground">No ideas yet. Write the first one above.</p>
            ) : (
              <ul className="-mt-4">
                {ideas.map((idea) => (
                  <IdeaRow key={idea.id} idea={idea} />
                ))}
              </ul>
            )
          }
        </QueryState>
      </Panel>
    </div>
  );
}
