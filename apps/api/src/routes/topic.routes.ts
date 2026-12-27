import { reorderTopicsSchema, topicInputSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { TopicController } from '../controllers/topic.controller.ts';
import { withInput } from '../middlewares/with-input.ts';
import { idParams } from '../validates/params.ts';

export function topicRoutes(controller: TopicController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({}, (_input, _req, res) => controller.list(res)),
  );
  router.post(
    '/',
    withInput({ body: topicInputSchema }, ({ body }, _req, res) => controller.create(body, res)),
  );
  router.put(
    '/order',
    withInput({ body: reorderTopicsSchema }, ({ body }, _req, res) =>
      controller.reorder(body, res),
    ),
  );
  router.patch(
    '/:id',
    withInput({ params: idParams, body: topicInputSchema }, ({ params, body }, _req, res) =>
      controller.rename(params.id, body, res),
    ),
  );
  router.delete(
    '/:id',
    withInput({ params: idParams }, ({ params }, _req, res) => controller.remove(params.id, res)),
  );
  return router;
}
