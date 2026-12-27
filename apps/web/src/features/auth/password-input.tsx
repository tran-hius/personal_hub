import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { Input } from '../../components/ui/input.tsx';

type PasswordInputProps = Omit<ComponentProps<typeof Input>, 'type'> & {
  /** Tên của thứ đang nhập, để nút hiện chữ nói đúng. */
  secretName?: string;
};

/** Ô mật khẩu có nút hiện chữ vừa gõ. Nút không gửi form và nằm sau ô nhập khi đi bằng bàn phím. */
export function PasswordInput({ secretName = 'password', ...props }: PasswordInputProps) {
  const [isShown, setIsShown] = useState(false);
  const Icon = isShown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={isShown ? 'text' : 'password'} className="pr-11" />
      <button
        type="button"
        aria-label={`${isShown ? 'Hide' : 'Show'} ${secretName}`}
        onClick={() => {
          setIsShown(!isShown);
        }}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Icon className="size-4" />
      </button>
    </div>
  );
}
