import { Router } from 'express';
import type { PublishingController } from '../controllers/publishing.controller.ts';
import type { TrashController } from '../controllers/trash.controller.ts';
import { onArticle } from './on-article.ts';

/** Các hành động đổi trạng thái của một bài, nằm dưới `/api/admin/articles`. */
export function publishingRoutes(publishing: PublishingController, trash: TrashController): Router {
  const router = Router();
  router.post(
    '/:id/publish',
    onArticle((ref, res) => publishing.publish(ref, res)),
  );
  router.post(
    '/:id/unpublish',
    onArticle((ref, res) => publishing.unpublish(ref, res)),
  );
  router.post(
    '/:id/mark-ready',
    onArticle((ref, res) => publishing.markReady(ref, true, res)),
  );
  router.post(
    '/:id/unmark-ready',
    onArticle((ref, res) => publishing.markReady(ref, false, res)),
  );
  router.post(
    '/:id/pin',
    onArticle((ref, res) => publishing.pin(ref, res)),
  );
  router.post(
    '/:id/unpin',
    onArticle((ref, res) => publishing.unpin(ref, res)),
  );
  router.post(
    '/:id/trash',
    onArticle((ref, res) => trash.moveToTrash(ref, res)),
  );
  return router;
}
