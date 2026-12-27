import { Router } from 'express';
import type { HealthController } from '../controllers/health.controller.ts';
import { withInput } from '../middlewares/with-input.ts';

export function healthRoutes(controller: HealthController): Router {
  return Router().get(
    '/',
    withInput({}, (_input, _req, res) => controller.show(res)),
  );
}
