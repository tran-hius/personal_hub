import type { Response } from 'express';
import type { AssistantKeyService } from '../services/assistant-key.service.ts';
import type { PluginService } from '../services/plugin.service.ts';
import type { SkillService } from '../services/skill.service.ts';

type Services = { key: AssistantKeyService; skills: SkillService; plugins: PluginService };
export type ShowSettings = (res: Response, status?: number) => Promise<void>;

/** Mọi thay đổi trả về toàn bộ thiết lập mới, để trang luôn hiện đúng những gì đã lưu. */
export const showSettings =
  ({ key, skills, plugins }: Services): ShowSettings =>
  async (res, status = 200) => {
    const settings = {
      ...(await key.info()),
      plugins: await plugins.list(),
      skills: await skills.list(),
    };
    res.status(status).json({ data: settings });
  };
