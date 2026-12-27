import type {
  AiService,
  AssistantModel,
  AssistantSettings,
  CreateSkillInput,
  InstallPluginInput,
  UpdateSkillInput,
} from '@personal-hub/shared';
import { adminData } from './admin-request.ts';

const PATH = '/assistant/settings';
const accountPath = (service: AiService) => `${PATH}/accounts/${service}`;
type Changed = Promise<AssistantSettings>;

/** Mọi thay đổi đều trả về toàn bộ thiết lập mới. */
export const assistantSettingsApi = {
  get: (): Changed => adminData('GET', PATH),
  chooseService: (service: AiService): Changed => adminData('PUT', `${PATH}/service`, { service }),
  models: (service: AiService): Promise<AssistantModel[]> =>
    adminData('GET', `${accountPath(service)}/models`),
  saveKey: (service: AiService, apiKey: string): Changed =>
    adminData('PUT', `${accountPath(service)}/key`, { apiKey }),
  removeKey: (service: AiService): Changed => adminData('DELETE', `${accountPath(service)}/key`),
  chooseModel: (service: AiService, model: string): Changed =>
    adminData('PUT', `${accountPath(service)}/model`, { model }),
  createSkill: (input: CreateSkillInput): Changed => adminData('POST', `${PATH}/skills`, input),
  updateSkill: (id: string, input: UpdateSkillInput): Changed =>
    adminData('PATCH', `${PATH}/skills/${id}`, input),
  deleteSkill: (id: string): Changed => adminData('DELETE', `${PATH}/skills/${id}`),
  installPlugin: (input: InstallPluginInput): Changed => adminData('PUT', `${PATH}/plugins`, input),
  updatePlugin: (name: string, isEnabled: boolean): Changed =>
    adminData('PATCH', `${PATH}/plugins/${name}`, { isEnabled }),
  deletePlugin: (name: string): Changed => adminData('DELETE', `${PATH}/plugins/${name}`),
};
