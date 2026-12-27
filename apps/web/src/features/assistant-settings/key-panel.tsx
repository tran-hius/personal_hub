import type { AiAccount, AiService } from '@personal-hub/shared';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { Field } from '../../components/field.tsx';
import { Panel } from '../../components/panel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { messageOf } from '../../services/api-error.ts';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import { PasswordInput } from '../auth/password-input.tsx';
import { AI_SERVICE_TEXTS } from './ai-services.ts';
import { useSettingsChange } from './use-assistant-settings.ts';

const OutsideLink = ({ label, url }: { label: string; url: string }) => (
  <a href={url} target="_blank" rel="noreferrer" className="text-link underline">
    {label}
  </a>
);

const Hint = ({ service }: { service: AiService }) => (
  <>
    Create a key at <OutsideLink {...AI_SERVICE_TEXTS[service].keyPage} />. It is tested, encrypted,
    and never shown again.
  </>
);

type KeyFormProps = {
  service: AiService;
  onSaved: () => void;
  onCancel?: (() => void) | undefined;
};

function KeyForm({ service, onSaved, onCancel }: KeyFormProps) {
  const [apiKey, setApiKey] = useState('');
  const { mutate, isPending, error } = useSettingsChange((key: string) =>
    assistantSettingsApi.saveKey(service, key),
  );
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        mutate(apiKey.trim(), { onSuccess: onSaved });
      }}
    >
      <Field
        label={`${AI_SERVICE_TEXTS[service].name} API key`}
        hint={<Hint service={service} />}
        error={error && messageOf(error)}
      >
        {(control) => (
          <PasswordInput
            {...control}
            secretName="key"
            // Xin trình duyệt đừng lưu khóa như mật khẩu của trang này. Có trình duyệt vẫn hỏi.
            autoComplete="off"
            spellCheck={false}
            value={apiKey}
            onChange={({ target }) => {
              setApiKey(target.value);
            }}
          />
        )}
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={isPending || apiKey.trim() === ''}>
          {isPending ? 'Testing the key...' : 'Save key'}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

type AccountProps = { service: AiService; account: AiAccount };

function SavedKey({ service, account, onReplace }: AccountProps & { onReplace: () => void }) {
  const [isRemoving, setIsRemoving] = useState(false);
  const removal = useSettingsChange(() => assistantSettingsApi.removeKey(service));
  const { name, keyPage } = AI_SERVICE_TEXTS[service];
  const isFromFile = account.keySource === 'env';
  return (
    <div className="grid gap-4">
      <p>
        Connected with the key ending in <code>{account.keyHint}</code>
        {isFromFile && (
          <>
            , read from your <code>.env</code> file
          </>
        )}
        .
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onReplace}>
          {isFromFile ? 'Use another key' : 'Replace key'}
        </Button>
        {!isFromFile && (
          <Button
            variant="ghost"
            className="text-destructive"
            onClick={() => {
              setIsRemoving(true);
            }}
          >
            Remove key
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={isRemoving}
        title="Remove this key?"
        description={`This deletes the saved key from this site. The writer stops using ${name}, unless your .env file has a key for it. The key itself still exists at ${keyPage.label}.`}
        confirmLabel="Remove key"
        isPending={removal.isPending}
        error={removal.error}
        onConfirm={() => {
          removal.mutate(undefined, {
            onSuccess: () => {
              setIsRemoving(false);
            },
          });
        }}
        onClose={() => {
          setIsRemoving(false);
        }}
      />
    </div>
  );
}

export function KeyPanel({ service, account }: AccountProps) {
  const { note, notePage } = AI_SERVICE_TEXTS[service];
  const [isReplacing, setIsReplacing] = useState(false);
  const hasKey = account.keySource !== null;
  const stopReplacing = () => {
    setIsReplacing(false);
  };
  return (
    <Panel title="Key">
      {hasKey && !isReplacing ? (
        <SavedKey
          service={service}
          account={account}
          onReplace={() => {
            setIsReplacing(true);
          }}
        />
      ) : (
        <KeyForm
          service={service}
          onSaved={stopReplacing}
          onCancel={hasKey ? stopReplacing : undefined}
        />
      )}
      <p className="mt-4 text-sm text-muted-foreground">
        {note}
        {notePage && (
          <>
            {' '}
            <OutsideLink {...notePage} />
          </>
        )}
      </p>
    </Panel>
  );
}
