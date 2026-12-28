import type { LoginInput } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Field } from '../../components/field.tsx';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Input } from '../../components/ui/input.tsx';
import { detailsOf, isApiError } from '../../services/api-error.ts';
import { requestEmailCode, session } from '../../services/session.ts';
import { CodeField, type CodeSources } from './code-field.tsx';
import { describeAttempt } from './describe-attempt.ts';
import { PasswordInput } from './password-input.tsx';
import { useEmailCode, type EmailCode } from './use-email-code.ts';

type StepProps = { isPending: boolean; error: unknown };
type PasswordStepProps = StepProps & { onSubmit: (credentials: LoginInput) => void };
type CodeStepProps = StepProps & {
  sources: CodeSources;
  email: EmailCode;
  onSubmit: (code: string) => void;
  onBack: () => void;
};
type Credentials = Pick<LoginInput, 'username' | 'password'>;
type Awaiting = { credentials: Credentials; sources: CodeSources };

function PasswordStep({ isPending, error, onSubmit }: PasswordStepProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(Object.fromEntries(new FormData(event.currentTarget)) as LoginInput);
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field label="Username">
        {(control) => <Input {...control} name="username" autoComplete="username" required />}
      </Field>
      <Field label="Password">
        {(control) => (
          <PasswordInput {...control} name="password" autoComplete="current-password" required />
        )}
      </Field>
      {error !== null && <Notice tone="error">{describeAttempt(error)}</Notice>}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  );
}

function CodeStep({ isPending, error, onSubmit, onBack, ...codeProps }: CodeStepProps) {
  const [code, setCode] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isPending) onSubmit(code);
  };
  // Lần đầu tới bước này là do máy chủ hỏi mã, không phải do người dùng làm sai.
  const isAsking = isApiError(error, 'TWO_FACTOR_REQUIRED');
  return (
    <form onSubmit={submit} className="grid gap-4">
      <CodeField
        {...codeProps}
        value={code}
        onChange={setCode}
        autoFocus
        error={error === null || isAsking ? null : describeAttempt(error)}
      />
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Verifying...' : 'Verify'}
      </Button>
      <Button variant="ghost" disabled={isPending} onClick={onBack}>
        Back
      </Button>
    </form>
  );
}

/** Hỏi mật khẩu trước, rồi chỉ hỏi mã khi máy chủ đòi. Mật khẩu chỉ nằm trong bộ nhớ của trang tới lúc đó. */
export function LoginForm() {
  const [awaiting, setAwaiting] = useState<Awaiting | null>(null);
  const emailCode = useEmailCode<Credentials>(requestEmailCode);
  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: (credentials: LoginInput) => session.signIn(credentials),
    onError: (problem, { username, password, code }) => {
      const asked = detailsOf(problem, 'TWO_FACTOR_REQUIRED');
      if (asked === null || code !== undefined) return;
      const credentials = { username, password };
      setAwaiting({ credentials, sources: { ...asked, hasRecovery: true } });
      // Chỉ dùng email thì chắc chắn cần mã, nên gửi luôn cho đỡ một lần bấm.
      if (asked.hasEmail && !asked.hasApp) emailCode.mutate(credentials);
    },
  });
  if (awaiting === null)
    return <PasswordStep isPending={isPending} error={error} onSubmit={mutate} />;
  const { credentials, sources } = awaiting;
  return (
    <CodeStep
      isPending={isPending}
      error={error}
      sources={sources}
      email={{
        ...emailCode,
        send: () => {
          reset();
          emailCode.mutate(credentials);
        },
      }}
      onSubmit={(code) => {
        mutate({ ...credentials, code });
      }}
      onBack={() => {
        reset();
        emailCode.reset();
        setAwaiting(null);
      }}
    />
  );
}
