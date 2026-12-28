import type { RecoveryCodes, TwoFactorSetup } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { CopyButton } from '../../components/copy-button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Button } from '../../components/ui/button.tsx';
import { accountApi } from '../../services/account-api.ts';
import type { CodeSources } from '../auth/code-field.tsx';
import { NO_PROOF, OwnerFields, type OwnerProof } from './owner-fields.tsx';
import { QrImage } from './qr-image.tsx';

/** Chia nhóm bốn chữ, để gõ tay vào điện thoại đỡ nhầm. */
const grouped = (secret: string) => secret.replace(/(.{4})(?=.)/g, '$1 ');

const AppStep = ({ setup: { secret, uri } }: { setup: TwoFactorSetup }) => (
  <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
    <QrImage text={uri} />
    <div className="grid justify-items-start gap-3 text-sm">
      <p>
        Scan this with an authenticator app such as Google Authenticator or Microsoft Authenticator.
      </p>
      <a href={uri} className="text-link underline">
        Or open the app on this phone
      </a>
      <p className="text-muted-foreground">Can't scan? Type this key into the app:</p>
      <code className="font-mono wrap-anywhere">{grouped(secret)}</code>
      <CopyButton text={secret} label="Copy key" />
    </div>
  </div>
);

type EnableDialogProps = {
  sources: CodeSources;
  enable: (proof: OwnerProof) => Promise<RecoveryCodes>;
  onEnabled: (recoveryCodes: string[]) => void;
  onClose: () => void;
  children: ReactNode;
};

/** Bước cuối của cả hai cách bật: nhập mật khẩu và một mã, để chắc là mã tới được tay mình. */
function EnableDialog({ sources, enable, onEnabled, onClose, children }: EnableDialogProps) {
  const [proof, setProof] = useState(NO_PROOF);
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => enable(proof),
    onSuccess: ({ recoveryCodes }) => {
      onEnabled(recoveryCodes);
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isPending) mutate();
  };
  return (
    <Modal open title="Turn on two-step sign-in" onClose={isPending ? undefined : onClose}>
      {children}
      <form onSubmit={submit} className="grid gap-4">
        <OwnerFields proof={proof} onChange={setProof} error={error} sources={sources} />
        <p className="text-sm text-muted-foreground">Your other devices will be signed out.</p>
        <ModalActions>
          <Button variant="outline" disabled={isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Turning on...' : 'Turn on two-step sign-in'}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}

const APP_ONLY: CodeSources = { hasApp: true, hasEmail: false, hasRecovery: false };
const EMAIL_ONLY: CodeSources = { hasApp: false, hasEmail: true, hasRecovery: false };

type SetupProps = Pick<EnableDialogProps, 'onEnabled' | 'onClose'>;

export const AppSetupDialog = ({ setup, ...props }: SetupProps & { setup: TwoFactorSetup }) => (
  <EnableDialog
    {...props}
    sources={APP_ONLY}
    enable={(proof) => accountApi.enableTwoFactor({ ...proof, secret: setup.secret })}
  >
    <AppStep setup={setup} />
  </EnableDialog>
);

export const EmailSetupDialog = (props: SetupProps) => (
  <EnableDialog {...props} sources={EMAIL_ONLY} enable={accountApi.enableEmailCodes}>
    <p className="text-sm">
      We just emailed you a code. Enter it here to prove that the emails reach you. Check the spam
      folder too.
    </p>
  </EnableDialog>
);
