import { listAlertsQuerySchema, markAlertsReadSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { SecurityController } from '../controllers/security.controller.ts';
import { networkOf } from '../middlewares/identify-client.ts';
import { withInput } from '../middlewares/with-input.ts';

export function securityRoutes(security: SecurityController): Router {
  const router = Router();
  router.get(
    '/summary',
    withInput({}, (_input, _req, res) => security.summary(networkOf(res), res)),
  );
  router.get(
    '/alerts',
    withInput({ query: listAlertsQuerySchema }, ({ query }, _req, res) =>
      security.list(query, res),
    ),
  );
  router.post(
    '/alerts/read',
    withInput({ body: markAlertsReadSchema }, ({ body }, _req, res) =>
      security.markRead(body, res),
    ),
  );
  router.post(
    '/alerts/test',
    withInput({}, (_input, _req, res) => security.sendTest(res)),
  );
  return router;
}
