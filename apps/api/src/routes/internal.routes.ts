import { Router } from 'express';
import type { CleanupController } from '../controllers/cleanup.controller.ts';
import { withInput } from '../middlewares/with-input.ts';

export function internalRoutes(cleanup: CleanupController): Router {
  return Router().post(
    '/cleanup',
    withInput({}, (_input, _req, res) => cleanup.run(res)),
  );
}
