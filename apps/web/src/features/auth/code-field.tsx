import { useState } from 'react';
import { Field } from '../../components/field.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Input } from '../../components/ui/input.tsx';
import { EmailCodeButton } from './email-code-button.tsx';
import type { EmailCode } from './use-email-code.ts';

/** Những loại mã được nhập ở ô này. */
export type CodeSources = { hasApp: boolean; hasEmail: boolean; hasRecovery: boolean };

type CodeFieldProps = {
  value: string;
  onChange: (code: string) => void;
  sources: CodeSources;
  email: EmailCode;
  error?: string | null;
  autoFocus?: boolean;
};

function hintOf({ hasApp, hasEmail }: CodeSources): string {
  if (!hasEmail) return 'From your authenticator app.';
  return hasApp ? 'From your authenticator app, or your email.' : 'From your email.';
}

/** Mã dự phòng có chữ cái nên cần bàn phím khác trên điện thoại, và không cho trình duyệt nhớ. */
const RECOVERY = {
  label: 'Recovery code',
  hint: 'Each recovery code works once.',
  input: { autoComplete: 'off', inputMode: 'text' },
} as const;
const DIGITS = {
  label: '6-digit code',
  input: { autoComplete: 'one-time-code', inputMode: 'numeric' },
} as const;

type SwitchProps = { isRecovery: boolean; onSwitch: () => void };

const SwitchButton = ({ isRecovery, onSwitch }: SwitchProps) => (
  <Button variant="link" size="sm" className="justify-self-start px-0" onClick={onSwitch}>
    {isRecovery ? 'Use a 6-digit code' : 'Use a recovery code'}
  </Button>
);

/** Ô nhập mã của lớp thứ hai: từ ứng dụng, từ email, hoặc mã dự phòng. */
export function CodeField({ value, onChange, sources, email, error, autoFocus }: CodeFieldProps) {
  const hasDigits = sources.hasApp || sources.hasEmail;
  const [wantsRecovery, setWantsRecovery] = useState(false);
  const isRecovery = wantsRecovery || !hasDigits;
  const { label, hint, input } = isRecovery ? RECOVERY : { ...DIGITS, hint: hintOf(sources) };
  // Đổi loại mã hay xin mã mới thì chữ đang gõ không còn dùng được.
  const clearThen = (action: () => void) => () => {
    onChange('');
    action();
  };
  return (
    <div className="grid gap-2">
      <Field key={label} label={label} hint={hint} error={error}>
        {(control) => (
          <Input
            {...control}
            {...input}
            value={value}
            required
            autoFocus={wantsRecovery || autoFocus}
            autoCapitalize="characters"
            spellCheck={false}
            onChange={({ target }) => {
              onChange(target.value);
            }}
          />
        )}
      </Field>
      {sources.hasEmail && !isRecovery && (
        <EmailCodeButton email={{ ...email, send: clearThen(email.send) }} />
      )}
      {sources.hasRecovery && hasDigits && (
        <SwitchButton
          isRecovery={isRecovery}
          onSwitch={clearThen(() => {
            setWantsRecovery(!isRecovery);
          })}
        />
      )}
    </div>
  );
}
