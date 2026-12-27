import { listAuditLogsQuerySchema, statsQuerySchema } from '@personal-hub/shared';
import { Router } from 'express';
import type { ActivityController } from '../controllers/activity.controller.ts';
import type { StatsController } from '../controllers/stats.controller.ts';
import { sessionIdOf } from '../middlewares/require-access-token.ts';
import { withInput } from '../middlewares/with-input.ts';
import { sessionParams } from '../validates/params.ts';

/** Các phần chỉ để theo dõi: nhật ký, thiết bị đang đăng nhập, lượt xem. */
export function activityRoutes(activity: ActivityController, stats: StatsController): Router {
  const router = Router();
  router.get(
    '/audit-logs',
    withInput({ query: listAuditLogsQuerySchema }, ({ query }, _req, res) =>
      activity.listAuditLogs(query, res),
    ),
  );
  router.get(
    '/sessions',
    withInput({}, (_input, _req, res) => activity.listSessions(sessionIdOf(res), res)),
  );
  router.delete(
    '/sessions',
    withInput({}, (_input, _req, res) => activity.revokeOtherSessions(sessionIdOf(res), res)),
  );
  router.delete(
    '/sessions/:id',
    withInput({ params: sessionParams }, ({ params }, _req, res) =>
      activity.revokeSession(params.id, res),
    ),
  );
  router.get(
    '/stats',
    withInput({ query: statsQuerySchema }, ({ query }, _req, res) => stats.show(query, res)),
  );
  return router;
}
