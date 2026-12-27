import { loginSchema } from '@personal-hub/shared';
import cookieParser from 'cookie-parser';
import { Router } from 'express';
import type { AuthController } from '../controllers/auth.controller.ts';
import { withInput } from '../middlewares/with-input.ts';

export function authRoutes(controller: AuthController): Router {
  const router = Router();
  router.use(cookieParser());
  router.post(
    '/login',
    withInput({ body: loginSchema }, ({ body }, req, res) => controller.login(body, req, res)),
  );
  router.post(
    '/refresh',
    withInput({}, (_input, req, res) => controller.refresh(req, res)),
  );
  router.post(
    '/logout',
    withInput({}, (_input, req, res) => controller.logout(req, res)),
  );
  return router;
}
