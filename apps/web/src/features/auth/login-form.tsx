import type { LoginInput } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Field } from '../../components/field.tsx';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Input } from '../../components/ui/input.tsx';
import { isApiError } from '../../services/api-error.ts';
import { session } from '../../services/session.ts';
import { CodeField } from './code-field.tsx';
import { describeAttempt } from './describe-attempt.ts';
import { PasswordInput } from './password-input.tsx';

type StepProps = { isPending: boolean; error: unknown };
type PasswordStepProps = StepProps & { onSubmit: (credentials: LoginInput) => void };
type CodeStepProps = StepProps & { onSubmit: (code: string) => void; onBack: () => void };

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

function CodeStep({ isPending, error, onSubmit, onBack }: CodeStepProps) {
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
  const [awaitingCode, setAwaitingCode] = useState<LoginInput | null>(null);
  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: (credentials: LoginInput) => session.signIn(credentials),
    onError: (problem, { username, password }) => {
      if (isApiError(problem, 'TWO_FACTOR_REQUIRED')) setAwaitingCode({ username, password });
    },
  });
  if (awaitingCode === null)
    return <PasswordStep isPending={isPending} error={error} onSubmit={mutate} />;
  return (
    <CodeStep
      isPending={isPending}
      error={error}
      onSubmit={(code) => {
        mutate({ ...awaitingCode, code });
      }}
      onBack={() => {
        reset();
        setAwaitingCode(null);
      }}
    />
  );
}
