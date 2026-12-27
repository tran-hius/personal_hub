import {
  chooseAiServiceSchema,
  createSkillSchema,
  installPluginSchema,
  pluginParamsSchema,
  saveAssistantKeySchema,
  saveAssistantModelSchema,
  updatePluginSchema,
  updateSkillSchema,
} from '@personal-hub/shared';
import { Router } from 'express';
import type { AiAccountController } from '../controllers/ai-account.controller.ts';
import type { ShowSettings } from '../controllers/show-settings.ts';
import type { WriterSkillController } from '../controllers/writer-skill.controller.ts';
import { withInput } from '../middlewares/with-input.ts';
import { idParams, serviceParams } from '../validates/params.ts';

/** Các kỹ năng chủ trang thêm cho trợ lý. */
function skillRoutes(controller: WriterSkillController): Router {
  const router = Router();
  router.post(
    '/',
    withInput({ body: createSkillSchema }, ({ body }, _req, res) =>
      controller.createSkill(body, res),
    ),
  );
  router.patch(
    '/:id',
    withInput({ params: idParams, body: updateSkillSchema }, ({ params, body }, _req, res) =>
      controller.updateSkill(params.id, body, res),
    ),
  );
  router.delete(
    '/:id',
    withInput({ params: idParams }, ({ params }, _req, res) =>
      controller.deleteSkill(params.id, res),
    ),
  );
  return router;
}

/** Các gói kỹ năng. */
function pluginRoutes(controller: WriterSkillController): Router {
  const router = Router();
  router.put(
    '/',
    withInput({ body: installPluginSchema }, ({ body }, _req, res) =>
      controller.installPlugin(body, res),
    ),
  );
  router.patch(
    '/:name',
    withInput(
      { params: pluginParamsSchema, body: updatePluginSchema },
      ({ params, body }, _req, res) => controller.updatePlugin(params.name, body, res),
    ),
  );
  router.delete(
    '/:name',
    withInput({ params: pluginParamsSchema }, ({ params }, _req, res) =>
      controller.deletePlugin(params.name, res),
    ),
  );
  return router;
}

/** Khóa và model của từng dịch vụ AI. */
function accountRoutes(controller: AiAccountController): Router {
  const router = Router();
  router.get(
    '/:service/models',
    withInput({ params: serviceParams }, ({ params }, _req, res) =>
      controller.listModels(params.service, res),
    ),
  );
  router.put(
    '/:service/key',
    withInput(
      { params: serviceParams, body: saveAssistantKeySchema },
      ({ params, body }, _req, res) => controller.saveKey(params.service, body, res),
    ),
  );
  router.delete(
    '/:service/key',
    withInput({ params: serviceParams }, ({ params }, _req, res) =>
      controller.removeKey(params.service, res),
    ),
  );
  router.put(
    '/:service/model',
    withInput(
      { params: serviceParams, body: saveAssistantModelSchema },
      ({ params, body }, _req, res) => controller.chooseModel(params.service, body, res),
    ),
  );
  return router;
}

export type SettingsControllers = {
  accounts: AiAccountController;
  skills: WriterSkillController;
  show: ShowSettings;
};

/** Dịch vụ, khóa, model, kỹ năng và plugin của trợ lý. */
export function assistantSettingsRoutes({ accounts, skills, show }: SettingsControllers): Router {
  const router = Router();
  router.get(
    '/',
    withInput({}, (_input, _req, res) => show(res)),
  );
  router.put(
    '/service',
    withInput({ body: chooseAiServiceSchema }, ({ body }, _req, res) =>
      accounts.chooseService(body, res),
    ),
  );
  router.use('/accounts', accountRoutes(accounts));
  router.use('/plugins', pluginRoutes(skills));
  router.use('/skills', skillRoutes(skills));
  return router;
}
