import { useMutation } from '@tanstack/react-query';

/** Lần xin mã qua email gần nhất: đang gửi, đã gửi, hay hỏng. `Input` là thứ máy chủ cần để gửi. */
export const useEmailCode = <Input = void>(send: (input: Input) => Promise<unknown>) =>
  useMutation({ mutationFn: send });

/** Phần ô nhập mã cần biết. `send` không nhận gì, để nút bấm không phải giữ mật khẩu. */
export type EmailCode = {
  send: () => void;
  isPending: boolean;
  isSuccess: boolean;
  error: Error | null;
};
