import type { TwoFactorSetup } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { CopyButton } from '../../components/copy-button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Button } from '../../components/ui/button.tsx';
import { accountApi } from '../../services/account-api.ts';
import { NO_PROOF, OwnerFields } from './owner-fields.tsx';
import { QrImage } from './qr-image.tsx';

type SetupDialogProps = {
  setup: TwoFactorSetup;
  onEnabled: (recoveryCodes: string[]) => void;
  onClose: () => void;
};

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

export function SetupDialog({ setup, onEnabled, onClose }: SetupDialogProps) {
  const [proof, setProof] = useState(NO_PROOF);
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => accountApi.enableTwoFactor({ ...proof, secret: setup.secret }),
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
      <AppStep setup={setup} />
      <form onSubmit={submit} className="grid gap-4">
        <OwnerFields proof={proof} onChange={setProof} error={error} allowsRecovery={false} />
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
