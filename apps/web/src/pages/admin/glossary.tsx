import { adminMeta } from '../../components/admin-meta.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { Panel } from '../../components/panel.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { TermForm } from '../../features/glossary/term-form.tsx';
import { TermRow } from '../../features/glossary/term-row.tsx';
import { useGlossary } from '../../features/glossary/use-glossary.ts';

export const meta = adminMeta('Glossary');

export default function GlossaryPage() {
  const query = useGlossary();
  return (
    <div className="grid max-w-3xl gap-5">
      <PageHeader
        title="Glossary"
        note="Explain a term once. Readers can open it in every post that uses it."
      />
      <Panel>
        <TermForm />
      </Panel>
      <Panel title="Terms">
        <QueryState query={query}>
          {(entries) =>
            entries.length === 0 ? (
              <p className="text-muted-foreground">No terms yet. Add the first one above.</p>
            ) : (
              <ul className="-mt-4">
                {entries.map((entry) => (
                  <TermRow key={entry.id} entry={entry} />
                ))}
              </ul>
            )
          }
        </QueryState>
      </Panel>
    </div>
  );
}
