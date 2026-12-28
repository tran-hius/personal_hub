import { useState } from 'react';
import { Button } from './ui/button.tsx';

type CopyButtonProps = { text: string; label: string };

/** Trình duyệt có thể không cho chép. Khi đó chữ vẫn đang hiện trên trang để chọn bằng tay. */
export function CopyButton({ text, label }: CopyButtonProps) {
  const [note, setNote] = useState(label);
  const copy = () => {
    navigator.clipboard.writeText(text).then(
      () => {
        setNote('Copied');
      },
      () => {
        setNote("Couldn't copy, select the text instead");
      },
    );
  };
  return (
    <Button variant="outline" size="sm" onClick={copy}>
      <span aria-live="polite">{note}</span>
    </Button>
  );
}
