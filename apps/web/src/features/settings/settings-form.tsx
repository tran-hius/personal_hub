import type { Settings, SortMode } from '@personal-hub/shared';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Panel } from '../../components/panel.tsx';
import { Field } from '../../components/field.tsx';
import { OptionSelect } from '../../components/option-select.tsx';
import { messageOf } from '../../services/api-error.ts';
import { MarkdownWorkspace } from '../editor/markdown-workspace.tsx';
import { useLeaveGuard } from '../editor/use-leave-guard.ts';
import { HomeFields } from './home-fields.tsx';
import { LeaveDialog } from './leave-dialog.tsx';
import { useSettingsForm } from './use-settings-form.ts';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'recently_updated', label: 'Recently updated first' },
] as const satisfies { value: SortMode; label: string }[];

type ConflictNoticeProps = { onResolve: (keep: 'theirs' | 'mine') => void; isPending: boolean };

const ConflictNotice = ({ onResolve, isPending }: ConflictNoticeProps) => (
  <Notice tone="error" className="grid justify-items-start gap-2">
    <p>
      Settings were saved in another window. Nothing has been overwritten. Which version do you want
      to keep?
    </p>
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={isPending}
        onClick={() => {
          onResolve('theirs');
        }}
      >
        Use the server version
      </Button>
      <Button
        size="sm"
        disabled={isPending}
        onClick={() => {
          onResolve('mine');
        }}
      >
        Overwrite with this version
      </Button>
    </div>
  </Notice>
);

export function SettingsForm({ initial }: { initial: Settings }) {
  const form = useSettingsForm(initial);
  const { fields, setField, isDirty, isPending, hasConflict, error } = form;
  const blocker = useLeaveGuard(isDirty);
  const statusBar = (
    <div className="grid gap-3">
      {hasConflict && <ConflictNotice onResolve={form.resolve} isPending={isPending} />}
      {error && !hasConflict && <Notice tone="error">{messageOf(error)}</Notice>}
      <div className="flex items-center gap-4">
        <Button disabled={!isDirty || isPending} onClick={form.save}>
          Save settings
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {isDirty ? 'Unsaved changes' : 'Saved'}
        </p>
      </div>
    </div>
  );
  return (
    <section className="grid gap-6">
      <HomeFields slogan={fields.slogan} intro={fields.intro} onChange={setField} />
      <Panel className="grid">
        <div className="max-w-sm">
          <Field
            label="Post order on the public site"
            hint="Used on list pages. Pinned posts always come first. The home page always shows the newest posts first."
          >
            {(control) => (
              <OptionSelect
                {...control}
                value={fields.defaultSort}
                options={SORT_OPTIONS}
                onChange={(defaultSort) => {
                  setField({ defaultSort });
                }}
              />
            )}
          </Field>
        </div>
      </Panel>
      <div className="grid gap-2">
        <h2 className="text-xl">About page</h2>
        <MarkdownWorkspace
          label="About page content"
          value={fields.aboutContent}
          statusBar={statusBar}
          onChange={(aboutContent) => {
            setField({ aboutContent });
          }}
        />
      </div>
      {statusBar}
      <LeaveDialog blocker={blocker} />
    </section>
  );
}
