import { loginSchema, passwordInputSchema } from '@personal-hub/shared';
import { z } from 'zod';

const MIN_PASSWORD_LENGTH = 12;

export const newPasswordSchema = passwordInputSchema.min(MIN_PASSWORD_LENGTH);
export const newUsernameSchema = z.string().trim().pipe(loginSchema.shape.username);
