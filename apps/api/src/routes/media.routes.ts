import { listMediaQuerySchema, mediaSignatureSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { MediaController } from '../controllers/media.controller.ts';
import { withInput } from '../middlewares/with-input.ts';
import { idParams } from '../validates/params.ts';

export function mediaRoutes(controller: MediaController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({ query: listMediaQuerySchema }, ({ query }, _req, res) =>
      controller.list(query, res),
    ),
  );
  router.post(
    '/signature',
    withInput({ body: mediaSignatureSchema }, ({ body }, _req, res) => controller.sign(body, res)),
  );
  router.post(
    '/:id/confirm',
    withInput({ params: idParams }, ({ params }, _req, res) => controller.confirm(params.id, res)),
  );
  return router;
}
