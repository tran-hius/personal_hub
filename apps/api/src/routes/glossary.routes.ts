import { termInputSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { GlossaryController } from '../controllers/glossary.controller.ts';
import { withInput } from '../middlewares/with-input.ts';
import { idParams } from '../validates/params.ts';

export function glossaryRoutes(glossary: GlossaryController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({}, (_input, _req, res) => glossary.list(res)),
  );
  router.post(
    '/',
    withInput({ body: termInputSchema }, ({ body }, _req, res) => glossary.add(body, res)),
  );
  router.put(
    '/:id',
    withInput({ params: idParams, body: termInputSchema }, ({ params, body }, _req, res) =>
      glossary.edit(params.id, body, res),
    ),
  );
  router.delete(
    '/:id',
    withInput({ params: idParams }, ({ params }, _req, res) => glossary.remove(params.id, res)),
  );
  return router;
}
