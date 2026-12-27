import type { ComponentProps } from 'react';
import { cn } from './ui/cn.ts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select.tsx';

type Option<T extends string> = { value: T; label: string };

/** Radix không nhận giá trị rỗng cho một lựa chọn, nên lựa chọn rỗng mang tên này ở bên trong. */
const NONE = '__none__';
const encode = (value: string) => value || NONE;

type OptionSelectProps<T extends string> = Pick<
  ComponentProps<'button'>,
  'id' | 'className' | 'aria-describedby' | 'aria-invalid'
> & {
  value: T;
  options: readonly Option<T>[];
  /** Hiện khi `value` không khớp lựa chọn nào. */
  placeholder?: string;
  onChange: (value: T) => void;
};

/** Ô chọn một trong nhiều, ghép từ Select của shadcn. */
export function OptionSelect<T extends string>({
  value,
  options,
  placeholder,
  onChange,
  className,
  ...props
}: OptionSelectProps<T>) {
  const selected = options.find((option) => option.value === value);
  return (
    <Select
      value={selected ? encode(selected.value) : ''}
      disabled={options.length === 0}
      onValueChange={(next) => {
        const chosen = options.find((option) => encode(option.value) === next);
        if (chosen) onChange(chosen.value);
      }}
    >
      <SelectTrigger className={cn('w-full min-w-0', className)} {...props}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        position="popper"
        align="start"
        className="max-w-(--radix-select-content-available-width)"
      >
        {options.map((option) => (
          <SelectItem key={option.value} value={encode(option.value)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
