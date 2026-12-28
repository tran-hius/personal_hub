import { listPublicArticlesQuerySchema, recordViewSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { PublicContentController } from '../controllers/public-content.controller.ts';
import type { StatsController } from '../controllers/stats.controller.ts';
import { networkOf } from '../middlewares/identify-client.ts';
import { withInput } from '../middlewares/with-input.ts';
import { slugParams } from '../validates/params.ts';

export function publicRoutes(controller: PublicContentController, stats: StatsController): Router {
  const router = Router();
  router.get(
    '/articles',
    withInput({ query: listPublicArticlesQuerySchema }, ({ query }, _req, res) =>
      controller.listArticles(query, res),
    ),
  );
  router.get(
    '/articles/:slug',
    withInput({ params: slugParams }, ({ params }, _req, res) =>
      controller.showArticle(params.slug, res),
    ),
  );
  router.post(
    '/articles/:slug/views',
    withInput({ params: slugParams, body: recordViewSchema }, ({ params, body }, req, res) =>
      stats.record({ ...params, ...body, network: networkOf(res) }, req, res),
    ),
  );
  router.get(
    '/topics',
    withInput({}, (_input, _req, res) => controller.listTopics(res)),
  );
  router.get(
    '/site',
    withInput({}, (_input, _req, res) => controller.showSite(res)),
  );
  router.get(
    '/snapshot',
    withInput({}, (_input, _req, res) => controller.showSnapshot(res)),
  );
  return router;
}
