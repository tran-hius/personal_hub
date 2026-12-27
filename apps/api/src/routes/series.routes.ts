import { createSeriesSchema, updateSeriesSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { SeriesController } from '../controllers/series.controller.ts';
import { withInput } from '../middlewares/with-input.ts';
import { idParams } from '../validates/params.ts';

export function seriesRoutes(controller: SeriesController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({}, (_input, _req, res) => controller.list(res)),
  );
  router.post(
    '/',
    withInput({ body: createSeriesSchema }, ({ body }, _req, res) => controller.create(body, res)),
  );
  router.patch(
    '/:id',
    withInput({ params: idParams, body: updateSeriesSchema }, ({ params, body }, _req, res) =>
      controller.update(params.id, body, res),
    ),
  );
  router.delete(
    '/:id',
    withInput({ params: idParams }, ({ params }, _req, res) => controller.remove(params.id, res)),
  );
  return router;
}
