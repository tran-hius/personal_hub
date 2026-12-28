import { loginSchema } from '@personal-hub/shared';
import { z } from 'zod';

export const newUsernameSchema = z.string().trim().pipe(loginSchema.shape.username);
