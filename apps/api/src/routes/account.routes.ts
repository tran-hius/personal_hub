import {
  changePasswordSchema,
  confirmOwnerSchema,
  enableEmailSchema,
  enableTwoFactorSchema,
} from '@personal-hub/shared';
import { Router } from 'express';
import type { AccountController } from '../controllers/account.controller.ts';
import { sessionIdOf } from '../middlewares/require-access-token.ts';
import { withInput } from '../middlewares/with-input.ts';

function twoFactorRoutes(account: AccountController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({}, (_input, _req, res) => account.showTwoFactor(res)),
  );
  router.post(
    '/setup',
    withInput({}, (_input, _req, res) => account.beginTwoFactor(sessionIdOf(res), res)),
  );
  router.post(
    '/enable',
    withInput({ body: enableTwoFactorSchema }, ({ body }, _req, res) =>
      account.enableTwoFactor(sessionIdOf(res), body, res),
    ),
  );
  router.post(
    '/email-code',
    withInput({}, (_input, _req, res) => account.sendCode(sessionIdOf(res), res)),
  );
  router.post(
    '/enable-email',
    withInput({ body: enableEmailSchema }, ({ body }, _req, res) =>
      account.enableByEmail(sessionIdOf(res), body, res),
    ),
  );
  router.post(
    '/recovery-codes',
    withInput({ body: confirmOwnerSchema }, ({ body }, _req, res) =>
      account.renewRecoveryCodes(sessionIdOf(res), body, res),
    ),
  );
  router.post(
    '/disable',
    withInput({ body: confirmOwnerSchema }, ({ body }, _req, res) =>
      account.disableTwoFactor(sessionIdOf(res), body, res),
    ),
  );
  return router;
}

/** Mật khẩu và đăng nhập 2 lớp của chủ trang. */
export function accountRoutes(account: AccountController): Router {
  const router = Router();
  router.use('/two-factor', twoFactorRoutes(account));
  router.post(
    '/password',
    withInput({ body: changePasswordSchema }, ({ body }, _req, res) =>
      account.changePassword(sessionIdOf(res), body, res),
    ),
  );
  return router;
}
