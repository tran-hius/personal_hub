import { Router } from 'express';
import type { SiteBuildController } from '../controllers/site-build.controller.ts';
import { withInput } from '../middlewares/with-input.ts';

export function siteBuildRoutes(controller: SiteBuildController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({}, (_input, _req, res) => controller.show(res)),
  );
  router.post(
    '/',
    withInput({}, (_input, _req, res) => controller.request(res)),
  );
  return router;
}
