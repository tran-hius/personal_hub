import {
  changePasswordSchema,
  confirmOwnerSchema,
  enableTwoFactorSchema,
} from '@personal-hub/shared';
import { Router } from 'express';
import type { AccountController } from '../controllers/account.controller.ts';
import { sessionIdOf } from '../middlewares/require-access-token.ts';
import { withInput } from '../middlewares/with-input.ts';

/** Mật khẩu và đăng nhập 2 lớp của chủ trang. */
export function accountRoutes(account: AccountController): Router {
  const router = Router();
  router.get(
    '/two-factor',
    withInput({}, (_input, _req, res) => account.showTwoFactor(res)),
  );
  router.post(
    '/two-factor/setup',
    withInput({}, (_input, _req, res) => account.beginTwoFactor(sessionIdOf(res), res)),
  );
  router.post(
    '/two-factor/enable',
    withInput({ body: enableTwoFactorSchema }, ({ body }, _req, res) =>
      account.enableTwoFactor(sessionIdOf(res), body, res),
    ),
  );
  router.post(
    '/two-factor/recovery-codes',
    withInput({ body: confirmOwnerSchema }, ({ body }, _req, res) =>
      account.renewRecoveryCodes(sessionIdOf(res), body, res),
    ),
  );
  router.post(
    '/two-factor/disable',
    withInput({ body: confirmOwnerSchema }, ({ body }, _req, res) =>
      account.disableTwoFactor(sessionIdOf(res), body, res),
    ),
  );
  router.post(
    '/password',
    withInput({ body: changePasswordSchema }, ({ body }, _req, res) =>
      account.changePassword(sessionIdOf(res), body, res),
    ),
  );
  return router;
}
