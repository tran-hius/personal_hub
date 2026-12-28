import { Field } from '../../components/field.tsx';
import { Notice } from '../../components/notice.tsx';
import { isApiError } from '../../services/api-error.ts';
import { accountApi } from '../../services/account-api.ts';
import { CodeField, type CodeSources } from '../auth/code-field.tsx';
import { describeAttempt } from '../auth/describe-attempt.ts';
import { PasswordInput } from '../auth/password-input.tsx';
import { useEmailCode } from '../auth/use-email-code.ts';

export type OwnerProof = { password: string; code: string };
type OwnerFieldsProps = {
  proof: OwnerProof;
  onChange: (proof: OwnerProof) => void;
  error: unknown;
  passwordLabel?: string;
  /** `null` là không phải nhập mã. */
  sources: CodeSources | null;
};

export const NO_PROOF: OwnerProof = { password: '', code: '' };

type Problems = { password: string | null; code: string | null; other: string | null };

/** Xếp lỗi về đúng ô bị sai. Lỗi không thuộc ô nào thì hiện ở dưới cùng. */
function problemsBehind(error: unknown): Problems {
  const none: Problems = { password: null, code: null, other: null };
  if (error === null) return none;
  const text = describeAttempt(error);
  if (isApiError(error, 'PASSWORD_INCORRECT')) return { ...none, password: text };
  if (isApiError(error, 'TWO_FACTOR_INCORRECT')) return { ...none, code: text };
  return { ...none, other: text };
}

/** Nhập lại mật khẩu và mã trước một việc quan trọng. Lỗi hiện ngay ở ô bị sai. */
export function OwnerFields({
  proof,
  onChange,
  error,
  passwordLabel = 'Your password',
  sources,
}: OwnerFieldsProps) {
  const problems = problemsBehind(error);
  const emailCode = useEmailCode(accountApi.sendEmailCode);
  return (
    <>
      <Field label={passwordLabel} error={problems.password}>
        {(control) => (
          <PasswordInput
            {...control}
            secretName={passwordLabel.toLowerCase()}
            autoComplete="current-password"
            required
            value={proof.password}
            onChange={({ target }) => {
              onChange({ ...proof, password: target.value });
            }}
          />
        )}
      </Field>
      {sources && (
        <CodeField
          value={proof.code}
          sources={sources}
          email={{ ...emailCode, send: emailCode.mutate }}
          error={problems.code}
          onChange={(code) => {
            onChange({ ...proof, code });
          }}
        />
      )}
      {problems.other && <Notice tone="error">{problems.other}</Notice>}
    </>
  );
}
