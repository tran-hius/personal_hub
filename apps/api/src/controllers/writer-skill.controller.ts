import type {
  CreateSkillInput,
  InstallPluginInput,
  UpdatePluginInput,
  UpdateSkillInput,
} from '@personal-hub/shared';
import type { Response } from 'express';
import type { PluginService } from '../services/plugin.service.ts';
import type { SkillService } from '../services/skill.service.ts';
import type { ShowSettings } from './show-settings.ts';

/** Các kỹ năng của trợ lý, thêm từng cái hoặc theo plugin. */
export class WriterSkillController {
  readonly #skills: SkillService;
  readonly #plugins: PluginService;
  readonly #show: ShowSettings;

  constructor(skills: SkillService, plugins: PluginService, show: ShowSettings) {
    this.#skills = skills;
    this.#plugins = plugins;
    this.#show = show;
  }

  async createSkill(input: CreateSkillInput, res: Response): Promise<void> {
    await this.#skills.create(input);
    await this.#show(res, 201);
  }

  async updateSkill(id: string, input: UpdateSkillInput, res: Response): Promise<void> {
    await this.#skills.update(id, input);
    await this.#show(res);
  }

  async deleteSkill(id: string, res: Response): Promise<void> {
    await this.#skills.delete(id);
    await this.#show(res);
  }

  async installPlugin(input: InstallPluginInput, res: Response): Promise<void> {
    await this.#plugins.install(input);
    await this.#show(res);
  }

  async updatePlugin(name: string, { isEnabled }: UpdatePluginInput, res: Response): Promise<void> {
    await this.#plugins.setEnabled(name, isEnabled);
    await this.#show(res);
  }

  async deletePlugin(name: string, res: Response): Promise<void> {
    await this.#plugins.delete(name);
    await this.#show(res);
  }
}
