import { updateSettingsSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { SettingsController } from '../controllers/settings.controller.ts';
import { withInput } from '../middlewares/with-input.ts';

export function settingsRoutes(controller: SettingsController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({}, (_input, _req, res) => controller.show(res)),
  );
  router.patch(
    '/',
    withInput({ body: updateSettingsSchema }, ({ body }, _req, res) =>
      controller.update(body, res),
    ),
  );
  return router;
}
