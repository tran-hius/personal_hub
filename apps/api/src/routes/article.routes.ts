import {
  createArticleSchema,
  listArticlesQuerySchema,
  updateArticleSchema,
} from '@personal-hub/shared';
import { Router } from 'express';
import type { ArticleController } from '../controllers/article.controller.ts';
import { withInput } from '../middlewares/with-input.ts';
import { idParams } from '../validates/params.ts';

export function articleRoutes(articles: ArticleController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({ query: listArticlesQuerySchema }, ({ query }, _req, res) =>
      articles.list(query, res),
    ),
  );
  router.post(
    '/',
    withInput({ body: createArticleSchema }, ({ body }, _req, res) => articles.create(body, res)),
  );
  router.get(
    '/:id',
    withInput({ params: idParams }, ({ params }, _req, res) => articles.show(params.id, res)),
  );
  router.patch(
    '/:id',
    withInput({ params: idParams, body: updateArticleSchema }, ({ params, body }, _req, res) =>
      articles.update(params.id, body, res),
    ),
  );
  return router;
}
