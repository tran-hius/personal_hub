import { useState } from 'react';
import { Field } from '../../components/field.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Input } from '../../components/ui/input.tsx';

type CodeFieldProps = {
  value: string;
  onChange: (code: string) => void;
  error?: string | null;
  /** Lúc bật 2 lớp thì phải dùng mã của ứng dụng, để chắc là ứng dụng đã lưu khóa. */
  allowsRecovery?: boolean;
  autoFocus?: boolean;
};

/** Ô nhập mã của ứng dụng xác thực. Mã dự phòng có chữ cái nên cần bàn phím khác trên điện thoại. */
export function CodeField({
  value,
  onChange,
  error,
  allowsRecovery = true,
  autoFocus = false,
}: CodeFieldProps) {
  const [isRecovery, setIsRecovery] = useState(false);
  return (
    <div className="grid justify-items-start gap-2">
      <div className="w-full">
        <Field
          key={isRecovery ? 'recovery' : 'app'}
          label={isRecovery ? 'Recovery code' : '6-digit code'}
          hint={isRecovery ? 'Each recovery code works once.' : 'From your authenticator app.'}
          error={error}
        >
          {(control) => (
            <Input
              {...control}
              value={value}
              required
              autoFocus={autoFocus || isRecovery}
              autoComplete={isRecovery ? 'off' : 'one-time-code'}
              inputMode={isRecovery ? 'text' : 'numeric'}
              autoCapitalize="characters"
              spellCheck={false}
              onChange={({ target }) => {
                onChange(target.value);
              }}
            />
          )}
        </Field>
      </div>
      {allowsRecovery && (
        <Button
          variant="link"
          size="sm"
          className="px-0"
          onClick={() => {
            setIsRecovery(!isRecovery);
            onChange('');
          }}
        >
          {isRecovery ? 'Use your authenticator app' : 'Use a recovery code'}
        </Button>
      )}
    </div>
  );
}
