import { Router } from 'express';
import type { RevisionController } from '../controllers/revision.controller.ts';
import { withInput } from '../middlewares/with-input.ts';
import { idParams, revisionParams } from '../validates/params.ts';

export function revisionRoutes(controller: RevisionController): Router {
  const router = Router();
  router.get(
    '/:id/revisions',
    withInput({ params: idParams }, ({ params }, _req, res) => controller.list(params.id, res)),
  );
  router.get(
    '/:id/revisions/:revisionId',
    withInput({ params: revisionParams }, ({ params }, _req, res) =>
      controller.show(params.id, params.revisionId, res),
    ),
  );
  return router;
}
