import { z } from 'zod';

/** Chuẩn hóa vì cùng một chữ tiếng Việt có dấu, mỗi bàn phím có thể gửi một chuỗi khác nhau. */
const usernameSchema = z.string().normalize('NFC').min(1).max(50);
/** Chỉ chặn giá trị vô lý. Độ dài tối thiểu được kiểm tra lúc đặt mật khẩu, không phải lúc đăng nhập. */
export const passwordInputSchema = z.string().min(1).max(128);

export const loginSchema = z.strictObject({
  username: usernameSchema,
  password: passwordInputSchema,
});

export const sessionSchema = z.strictObject({
  accessToken: z.string().min(1),
  expiresInSeconds: z.int().min(1),
  username: usernameSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type Session = z.infer<typeof sessionSchema>;
