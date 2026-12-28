import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { isApiError } from '../../services/api-error.ts';
import { describeAttempt } from './describe-attempt.ts';
import type { EmailCode } from './use-email-code.ts';

const problemOf = (error: Error) =>
  isApiError(error, 'UPSTREAM_FAILED')
    ? "The email couldn't be sent. Try again, or use a recovery code instead."
    : describeAttempt(error);

function labelOf({ isPending, isSuccess }: EmailCode): string {
  if (isPending) return 'Sending...';
  return isSuccess ? 'Email me a new code' : 'Email me a code';
}

export const EmailCodeButton = ({ email }: { email: EmailCode }) => (
  <div className="grid justify-items-start gap-2">
    <Button
      variant="outline"
      size="sm"
      disabled={email.isPending}
      onClick={() => {
        email.send();
      }}
    >
      {labelOf(email)}
    </Button>
    {email.isSuccess && (
      <Notice>Sent. Check your email, and the spam folder. The code works for 10 minutes.</Notice>
    )}
    {email.error && <Notice tone="error">{problemOf(email.error)}</Notice>}
  </div>
);
