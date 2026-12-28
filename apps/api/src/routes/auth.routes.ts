import { emailCodeSchema, loginSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { AuthController } from '../controllers/auth.controller.ts';
import { networkOf } from '../middlewares/identify-client.ts';
import { withInput } from '../middlewares/with-input.ts';

export function authRoutes(controller: AuthController): Router {
  const router = Router();
  router.post(
    '/login',
    withInput({ body: loginSchema }, ({ body }, req, res) =>
      controller.login({ ...body, network: networkOf(res) }, req, res),
    ),
  );
  router.post(
    '/email-code',
    withInput({ body: emailCodeSchema }, ({ body }, req, res) =>
      controller.sendEmailCode({ ...body, network: networkOf(res) }, req, res),
    ),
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
