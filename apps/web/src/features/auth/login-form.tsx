import { useMutation } from '@tanstack/react-query';
import type { LoginInput } from '@personal-hub/shared';
import type { FormEvent } from 'react';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { formatDuration } from '../../components/format-date.ts';
import { detailsOf, messageOf } from '../../services/api-error.ts';
import { session } from '../../services/session.ts';
import { PasswordInput } from './password-input.tsx';

function describe(error: unknown): string {
  const blocked = detailsOf(error, 'TOO_MANY_ATTEMPTS');
  if (!blocked) return messageOf(error);
  return `${messageOf(error)} Try again in ${formatDuration(blocked.retryAfterSeconds * 1000)}.`;
}

export function LoginForm() {
  const { mutate, isPending, error } = useMutation({
    mutationFn: (credentials: LoginInput) => session.signIn(credentials),
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    mutate(Object.fromEntries(form) as LoginInput);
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
      {error && <Notice tone="error">{describe(error)}</Notice>}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  );
}
