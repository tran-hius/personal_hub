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
import { describeAttempt } from '../auth/describe-attempt.ts';
import { ConfirmOwnerDialog } from './confirm-owner-dialog.tsx';
import { RecoveryCodesDialog } from './recovery-codes.tsx';
import { AppSetupDialog, EmailSetupDialog } from './two-factor-setup.tsx';
import { useRefreshTwoFactor, useTwoFactor } from './use-two-factor.ts';

const FEW_CODES = 3;

type Step =
  | { name: 'app'; setup: TwoFactorSetup }
  | { name: 'email' }
  | { name: 'codes'; codes: string[] }
  | { name: 'renew' }
  | { name: 'disable' };
type ViewProps = { onStep: (step: Step) => void };

function TurnedOff({ canEmail, onStep }: ViewProps & { canEmail: boolean }) {
  const app = useMutation({
    mutationFn: accountApi.beginTwoFactor,
    onSuccess: (setup) => {
      onStep({ name: 'app', setup });
    },
  });
  const email = useMutation({
    mutationFn: accountApi.sendEmailCode,
    onSuccess: () => {
      onStep({ name: 'email' });
    },
  });
  const isPending = app.isPending || email.isPending;
  const error = app.error ?? email.error;
  return (
    <div className="grid justify-items-start gap-3">
      <p className="text-sm text-muted-foreground">
        Off. Anyone who learns your password can sign in. Turn this on to also ask for a code, from
        an app on your phone{canEmail && ' or from your email'}.
      </p>
      {error && <Notice tone="error">{describeAttempt(error)}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button
          disabled={isPending}
          onClick={() => {
            app.mutate();
          }}
        >
          {app.isPending ? 'Preparing...' : 'Use an app'}
        </Button>
        {canEmail && (
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => {
              email.mutate();
            }}
          >
            {email.isPending ? 'Sending a code...' : 'Use email'}
          </Button>
        )}
      </div>
    </div>
  );
}

type TurnedOnProps = ViewProps & { status: TwoFactorStatus; enabledAt: string };

const TurnedOn = ({
  enabledAt,
  status: { hasApp, recoveryCodesLeft: codesLeft },
  onStep,
}: TurnedOnProps) => (
  <div className="grid gap-3">
    <p className="text-sm text-muted-foreground">
      On since {formatDateTime(enabledAt)}. Codes come{' '}
      {hasApp ? 'from your authenticator app' : 'by email'}. {plural(codesLeft, 'recovery code')}{' '}
      left.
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

const TwoFactorView = ({ status, onStep }: ViewProps & { status: TwoFactorStatus }) =>
  status.enabledAt === null ? (
    <TurnedOff canEmail={status.canEmail} onStep={onStep} />
  ) : (
    <TurnedOn enabledAt={status.enabledAt} status={status} onStep={onStep} />
  );

type StepDialogProps = { step: Step; onStep: (step: Step) => void; onClose: () => void };

function StepDialog({ step, onStep, onClose }: StepDialogProps) {
  const showCodes = (codes: string[]) => {
    onStep({ name: 'codes', codes });
  };
  if (step.name === 'app')
    return <AppSetupDialog setup={step.setup} onEnabled={showCodes} onClose={onClose} />;
  if (step.name === 'email') return <EmailSetupDialog onEnabled={showCodes} onClose={onClose} />;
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
