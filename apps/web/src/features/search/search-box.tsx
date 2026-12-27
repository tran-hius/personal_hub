import { useEffect, useId, useRef } from 'react';
import { Input } from '../../components/ui/input.tsx';

type SearchBoxProps = { typed: string; onType: (value: string) => void };

/**
 * Ô nhập tự giữ chữ của nó, vì `typed` đi vòng qua địa chỉ trang nên tới chậm hơn tay gõ. Nếu ép ô nhập theo
 * `typed` thì gõ nhanh sẽ mất chữ.
 */
export function SearchBox({ typed, onType }: SearchBoxProps) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const isReady = useRef(false);
  useEffect(() => {
    const input = ref.current;
    if (!input) return;
    const isFirst = !isReady.current;
    isReady.current = true;
    // Mạng chậm thì người đọc có thể đã gõ trước khi trang chạy xong.
    if (isFirst && input.value !== '') onType(input.value);
    // Địa chỉ đổi do bấm link hay nút quay lại, không phải do đang gõ.
    else if (isFirst || document.activeElement !== input) input.value = typed;
  }, [typed, onType]);
  return (
    <form
      role="search"
      className="mb-8 grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <label htmlFor={id} className="text-sm text-muted-foreground">
        Search titles and content
      </label>
      <Input
        ref={ref}
        id={id}
        type="search"
        autoFocus
        className="h-12 text-lg"
        onChange={({ target }) => {
          onType(target.value);
        }}
      />
    </form>
  );
}
