import { useId, type ReactNode } from 'react';
import { Label } from './ui/label.tsx';

type ControlProps = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true };
type FieldProps = {
  label: string;
  /** Hiện chữ "bắt buộc" cạnh nhãn, để biết trước khi gửi. */
  isRequired?: boolean;
  hint?: ReactNode;
  error?: string | null | undefined;
  children: (control: ControlProps) => ReactNode;
};

type FieldNoteProps = { id: string; isError: boolean; note: ReactNode };

const FieldNote = ({ id, isError, note }: FieldNoteProps) => (
  <p
    // Phần tử mới thì trình đọc màn hình mới đọc lỗi lên.
    key={isError ? 'error' : 'hint'}
    id={id}
    role={isError ? 'alert' : undefined}
    className={isError ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
  >
    {note}
  </p>
);

/** Nhãn, gợi ý và lỗi của một ô nhập, nối sẵn với ô đó cho trình đọc màn hình. */
export function Field({ label, isRequired = false, hint, error, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id} className="gap-1 leading-normal font-semibold">
        {label}
        {isRequired && <span className="font-normal text-muted-foreground">(required)</span>}
      </Label>
      {children({
        id,
        ...(note && { 'aria-describedby': noteId }),
        ...(error && { 'aria-invalid': true }),
      })}
      {note && <FieldNote id={noteId} isError={!!error} note={note} />}
    </div>
  );
}
