import { z } from 'zod';
import { passwordInputSchema, secondFactorSchema } from './account.ts';

/** Chuẩn hóa vì cùng một chữ tiếng Việt có dấu, mỗi bàn phím có thể gửi một chuỗi khác nhau. */
const usernameSchema = z.string().normalize('NFC').min(1).max(50);
export const loginSchema = z.strictObject({
  username: usernameSchema,
  password: passwordInputSchema,
  /** Chỉ cần khi tài khoản bật 2 lớp, API sẽ trả `TWO_FACTOR_REQUIRED` nếu thiếu. */
  code: secondFactorSchema.optional(),
});

/** Xin mã qua email. Phải đúng mật khẩu, nên người lạ không làm ngập hộp thư được. */
export const emailCodeSchema = loginSchema.omit({ code: true });

export const sessionSchema = z.strictObject({
  accessToken: z.string().min(1),
  expiresInSeconds: z.int().min(1),
  username: usernameSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type EmailCodeInput = z.infer<typeof emailCodeSchema>;
export type Session = z.infer<typeof sessionSchema>;
