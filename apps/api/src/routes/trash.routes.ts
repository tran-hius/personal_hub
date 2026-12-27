import { listTrashQuerySchema, purgeArticleSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { TrashController } from '../controllers/trash.controller.ts';
import { withInput } from '../middlewares/with-input.ts';
import { idParams } from '../validates/params.ts';
import { onArticle } from './on-article.ts';

export function trashRoutes(controller: TrashController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({ query: listTrashQuerySchema }, ({ query }, _req, res) =>
      controller.list(query, res),
    ),
  );
  router.post(
    '/:id/restore',
    onArticle((ref, res) => controller.restore(ref, res)),
  );
  router.post(
    '/:id/purge',
    withInput({ params: idParams, body: purgeArticleSchema }, ({ params, body }, _req, res) =>
      controller.purge(params.id, body, res),
    ),
  );
  return router;
}
