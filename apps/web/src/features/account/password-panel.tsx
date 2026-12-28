import { MIN_PASSWORD_LENGTH, newPasswordSchema } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Field } from '../../components/field.tsx';
import { Notice } from '../../components/notice.tsx';
import { Panel } from '../../components/panel.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Button } from '../../components/ui/button.tsx';
import { accountApi } from '../../services/account-api.ts';
import { PasswordInput } from '../auth/password-input.tsx';
import { useUsername } from '../auth/use-session-status.ts';
import { NO_PROOF, OwnerFields } from './owner-fields.tsx';
import { useTwoFactor } from './use-two-factor.ts';

const EMPTY = { ...NO_PROOF, newPassword: '', repeated: '' };
type Values = typeof EMPTY;
type Problems = { newPassword?: string; repeated?: string };

function problemsWith({ password, newPassword, repeated }: Values): Problems {
  if (!newPasswordSchema.safeParse(newPassword).success)
    return { newPassword: `Use at least ${MIN_PASSWORD_LENGTH} characters, and at most 128.` };
  if (newPassword === password) return { newPassword: 'Choose a password you are not using now.' };
  return newPassword === repeated ? {} : { repeated: "The two new passwords don't match." };
}

type NewPasswordFieldProps = {
  label: string;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
};

const NewPasswordField = ({ label, value, error, onChange }: NewPasswordFieldProps) => (
  <Field label={label} error={error}>
    {(control) => (
      <PasswordInput
        {...control}
        secretName={label.toLowerCase()}
        autoComplete="new-password"
        required
        value={value}
        onChange={({ target }) => {
          onChange(target.value);
        }}
      />
    )}
  </Field>
);

function PasswordForm({ hasCode }: { hasCode: boolean }) {
  const username = useUsername();
  const [values, setValues] = useState(EMPTY);
  const [problems, setProblems] = useState<Problems>({});
  const { mutate, isPending, isSuccess, error } = useMutation({
    mutationFn: ({ password, newPassword, code }: Values) =>
      accountApi.changePassword({
        currentPassword: password,
        newPassword,
        ...(hasCode && { code }),
      }),
    onSuccess: () => {
      setValues(EMPTY);
    },
  });
  const change = (part: Partial<Values>) => {
    setValues({ ...values, ...part });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = problemsWith(values);
    setProblems(found);
    if (!isPending && Object.keys(found).length === 0) mutate(values);
  };
  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {/* Cho trình quản lý mật khẩu biết đang đổi mật khẩu của tài khoản nào. */}
      <input type="text" autoComplete="username" value={username ?? ''} readOnly hidden />
      <OwnerFields
        proof={values}
        onChange={change}
        error={error}
        passwordLabel="Current password"
        hasCode={hasCode}
      />
      <NewPasswordField
        label="New password"
        value={values.newPassword}
        error={problems.newPassword}
        onChange={(newPassword) => {
          change({ newPassword });
        }}
      />
      <NewPasswordField
        label="New password again"
        value={values.repeated}
        error={problems.repeated}
        onChange={(repeated) => {
          change({ repeated });
        }}
      />
      {isSuccess && <Notice>Password changed. Other devices were signed out.</Notice>}
      <Button type="submit" disabled={isPending} className="justify-self-start">
        {isPending ? 'Changing...' : 'Change password'}
      </Button>
    </form>
  );
}

export const PasswordPanel = () => (
  <Panel title="Change password">
    <QueryState query={useTwoFactor()}>
      {({ enabledAt }) => <PasswordForm hasCode={enabledAt !== null} />}
    </QueryState>
  </Panel>
);
