import { createIdeaSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { IdeaController } from '../controllers/idea.controller.ts';
import { withInput } from '../middlewares/with-input.ts';
import { idParams } from '../validates/params.ts';

export function ideaRoutes(ideas: IdeaController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({}, (_input, _req, res) => ideas.list(res)),
  );
  router.post(
    '/',
    withInput({ body: createIdeaSchema }, ({ body }, _req, res) => ideas.add(body, res)),
  );
  router.delete(
    '/:id',
    withInput({ params: idParams }, ({ params }, _req, res) => ideas.remove(params.id, res)),
  );
  router.post(
    '/:id/draft',
    withInput({ params: idParams }, ({ params }, _req, res) => ideas.toDraft(params.id, res)),
  );
  return router;
}
