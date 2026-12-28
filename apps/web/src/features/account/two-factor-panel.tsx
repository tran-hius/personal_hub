import type { RecoveryCodes, TwoFactorSetup, TwoFactorStatus } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { formatDateTime } from '../../components/format-date.ts';
import { Notice } from '../../components/notice.tsx';
import { Panel } from '../../components/panel.tsx';
import { plural } from '../../components/plural.ts';
import { QueryState } from '../../components/query-state.tsx';
import { Button } from '../../components/ui/button.tsx';
import { accountApi } from '../../services/account-api.ts';
import { messageOf } from '../../services/api-error.ts';
import { ConfirmOwnerDialog } from './confirm-owner-dialog.tsx';
import { RecoveryCodesDialog } from './recovery-codes.tsx';
import { SetupDialog } from './two-factor-setup.tsx';
import { useRefreshTwoFactor, useTwoFactor } from './use-two-factor.ts';

const FEW_CODES = 3;

type Step =
  | { name: 'setup'; setup: TwoFactorSetup }
  | { name: 'codes'; codes: string[] }
  | { name: 'renew' }
  | { name: 'disable' };
type ViewProps = { onStep: (step: Step) => void };

function TurnedOff({ onStep }: ViewProps) {
  const { mutate, isPending, error } = useMutation({
    mutationFn: accountApi.beginTwoFactor,
    onSuccess: (setup) => {
      onStep({ name: 'setup', setup });
    },
  });
  return (
    <div className="grid justify-items-start gap-3">
      <p className="text-sm text-muted-foreground">
        Off. Anyone who learns your password can sign in. Turn this on to also ask for a code from
        your phone.
      </p>
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      <Button
        disabled={isPending}
        onClick={() => {
          mutate();
        }}
      >
        {isPending ? 'Preparing...' : 'Turn on'}
      </Button>
    </div>
  );
}

const TurnedOn = ({
  enabledAt,
  codesLeft,
  onStep,
}: ViewProps & { enabledAt: string; codesLeft: number }) => (
  <div className="grid gap-3">
    <p className="text-sm text-muted-foreground">
      On since {formatDateTime(enabledAt)}. {plural(codesLeft, 'recovery code')} left.
      {codesLeft <= FEW_CODES && ' Make new ones soon, or a lost phone could lock you out.'}
    </p>
    <div className="flex flex-wrap gap-3">
      <Button
        variant="outline"
        onClick={() => {
          onStep({ name: 'renew' });
        }}
      >
        New recovery codes
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          onStep({ name: 'disable' });
        }}
      >
        Turn off
      </Button>
    </div>
  </div>
);

const TwoFactorView = ({
  status: { enabledAt, recoveryCodesLeft },
  onStep,
}: ViewProps & { status: TwoFactorStatus }) =>
  enabledAt === null ? (
    <TurnedOff onStep={onStep} />
  ) : (
    <TurnedOn enabledAt={enabledAt} codesLeft={recoveryCodesLeft} onStep={onStep} />
  );

type StepDialogProps = { step: Step; onStep: (step: Step) => void; onClose: () => void };

function StepDialog({ step, onStep, onClose }: StepDialogProps) {
  const showCodes = (codes: string[]) => {
    onStep({ name: 'codes', codes });
  };
  if (step.name === 'setup')
    return <SetupDialog setup={step.setup} onEnabled={showCodes} onClose={onClose} />;
  if (step.name === 'codes') return <RecoveryCodesDialog codes={step.codes} onClose={onClose} />;
  if (step.name === 'renew')
    return (
      <ConfirmOwnerDialog<RecoveryCodes>
        title="Make new recovery codes?"
        description="Your old recovery codes will stop working."
        action="Make new codes"
        run={accountApi.renewRecoveryCodes}
        onDone={({ recoveryCodes }) => {
          showCodes(recoveryCodes);
        }}
        onClose={onClose}
      />
    );
  return (
    <ConfirmOwnerDialog
      title="Turn off two-step sign-in?"
      description="After this, your password alone is enough to sign in."
      action="Turn off two-step sign-in"
      isDangerous
      run={accountApi.disableTwoFactor}
      onDone={onClose}
      onClose={onClose}
    />
  );
}

export function TwoFactorPanel() {
  const [step, setStep] = useState<Step | null>(null);
  const refresh = useRefreshTwoFactor();
  return (
    <Panel title="Two-step sign-in">
      <QueryState query={useTwoFactor()}>
        {(status) => <TwoFactorView status={status} onStep={setStep} />}
      </QueryState>
      {step && (
        <StepDialog
          step={step}
          onStep={setStep}
          onClose={() => {
            setStep(null);
            void refresh();
          }}
        />
      )}
    </Panel>
  );
}
