import { askAssistantSchema, rewriteSchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { AssistantController } from '../controllers/assistant.controller.ts';
import { sessionIdOf } from '../middlewares/require-access-token.ts';
import { withInput } from '../middlewares/with-input.ts';

export function assistantRoutes(controller: AssistantController): Router {
  const router = Router();
  router.get(
    '/',
    withInput({}, (_input, _req, res) => controller.status(res)),
  );
  router.post(
    '/messages',
    withInput({ body: askAssistantSchema }, ({ body }, _req, res) =>
      controller.ask(body, sessionIdOf(res), res),
    ),
  );
  router.post(
    '/rewrite',
    withInput({ body: rewriteSchema }, ({ body }, _req, res) =>
      controller.rewrite(body, sessionIdOf(res), res),
    ),
  );
  return router;
}
