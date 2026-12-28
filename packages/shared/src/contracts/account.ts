import { z } from 'zod';
import { countSchema, timestampSchema } from './primitives.ts';

export const MIN_PASSWORD_LENGTH = 12;
export const RECOVERY_CODE_LENGTH = 10;

/** Chỉ chặn giá trị vô lý. Độ dài tối thiểu được kiểm tra lúc đặt mật khẩu, không phải lúc đăng nhập. */
export const passwordInputSchema = z.string().min(1).max(128);
export const newPasswordSchema = passwordInputSchema.min(MIN_PASSWORD_LENGTH);

/** Bỏ dấu cách và gạch nối, vì ứng dụng xác thực hay hiện `123 456` và mã dự phòng có gạch cho dễ đọc. */
const typedCode = z
  .string()
  .max(40)
  .transform((text) => text.replace(/[\s-]/g, '').toUpperCase());
const appCodeSchema = typedCode.pipe(z.string().regex(/^[0-9]{6}$/));

/** Mã 6 số của ứng dụng xác thực, hoặc một mã dự phòng. */
export const secondFactorSchema = typedCode.pipe(
  z.string().regex(new RegExp(`^(?:[0-9]{6}|[A-Z2-7]{${RECOVERY_CODE_LENGTH}})$`)),
);

export const twoFactorStatusSchema = z.strictObject({
  /** `null` là đang tắt. */
  enabledAt: timestampSchema.nullable(),
  recoveryCodesLeft: countSchema,
  /** Có ứng dụng xác thực. Đang bật mà không có thì chỉ dùng mã qua email. */
  hasApp: z.boolean(),
  /** Máy chủ đã cài email, nên gửi được mã. */
  canEmail: z.boolean(),
});

export const twoFactorSetupSchema = z.strictObject({
  secret: z.string().regex(/^[A-Z2-7]{32}$/),
  /** Địa chỉ `otpauth://` nằm trong mã QR. */
  uri: z.string(),
});

export const enableTwoFactorSchema = z.strictObject({
  password: passwordInputSchema,
  secret: twoFactorSetupSchema.shape.secret,
  /** Phải là mã của ứng dụng, để chắc chắn ứng dụng đã lưu đúng khóa rồi mới bật. */
  code: appCodeSchema,
});

/** Bật bằng email. Phải nhập mã vừa nhận, để chắc chắn thư tới được nơi rồi mới bật. */
export const enableEmailSchema = z.strictObject({
  password: passwordInputSchema,
  code: appCodeSchema,
});

export const confirmOwnerSchema = z.strictObject({
  password: passwordInputSchema,
  code: secondFactorSchema,
});

/** Chỉ trả về đúng một lần, sau đó máy chủ chỉ còn giữ bản băm. */
export const recoveryCodesSchema = z.strictObject({ recoveryCodes: z.array(z.string()) });

export const changePasswordSchema = z
  .strictObject({
    currentPassword: passwordInputSchema,
    newPassword: newPasswordSchema,
    code: secondFactorSchema.optional(),
  })
  .refine(({ currentPassword, newPassword }) => currentPassword !== newPassword, {
    path: ['newPassword'],
  });

export type TwoFactorStatus = z.infer<typeof twoFactorStatusSchema>;
export type TwoFactorSetup = z.infer<typeof twoFactorSetupSchema>;
export type EnableTwoFactorInput = z.infer<typeof enableTwoFactorSchema>;
export type EnableEmailInput = z.infer<typeof enableEmailSchema>;
export type ConfirmOwnerInput = z.infer<typeof confirmOwnerSchema>;
export type RecoveryCodes = z.infer<typeof recoveryCodesSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
