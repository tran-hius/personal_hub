import { MAX_SKILLS, type InstallPluginInput, type WriterPlugin } from '@personal-hub/shared';
import type { AssistantConfigRepository } from '../interfaces/assistant-config-repository.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';
import { assertNamesDiffer } from './skill.service.ts';

/**
 * Các plugin chủ trang thêm cho trợ lý. Plugin ở đây chỉ là một gói kỹ năng dạng chữ:
 * phần chương trình của gói không được gửi lên, nên thêm plugin không cho trợ lý quyền nào mới.
 */
export class PluginService {
  readonly #config: AssistantConfigRepository;
  readonly #clock: Clock;

  constructor(config: AssistantConfigRepository, clock: Clock) {
    this.#config = config;
    this.#clock = clock;
  }

  async list(): Promise<WriterPlugin[]> {
    const { plugins } = await this.#config.find();
    return plugins.map(({ installedAt, ...plugin }) => ({
      ...plugin,
      installedAt: installedAt.toISOString(),
    }));
  }

  /** Đã có plugin cùng tên thì thay bằng bản mới, và kỹ năng nào đang tắt vẫn tắt. */
  async install({ skills: files, ...plugin }: InstallPluginInput): Promise<void> {
    const { skills: saved } = await this.#config.find();
    const others = saved.filter((skill) => skill.plugin !== plugin.name);
    const old = saved.filter((skill) => skill.plugin === plugin.name);
    // Cả gói đang tắt thì bản cập nhật không được tự bật một phần của nó lên.
    const isOn = old.length === 0 || old.some(({ isEnabled }) => isEnabled);
    if (others.length + files.length > MAX_SKILLS) throw new AppError('SKILL_LIMIT_REACHED');
    const now = this.#clock();
    const skills = files.map((file) => {
      const name = `${plugin.name}:${file.name}`;
      const current = old.find((skill) => skill.name === name);
      return {
        id: current?.id ?? createId(now),
        ...file,
        name,
        plugin: plugin.name,
        isEnabled: current?.isEnabled ?? isOn,
        createdAt: current?.createdAt ?? now,
        updatedAt: now,
      };
    });
    assertNamesDiffer([...others, ...skills].map(({ name }) => name));
    await this.#config.savePlugin({ ...plugin, installedAt: now }, skills);
  }

  async setEnabled(name: string, isEnabled: boolean): Promise<void> {
    if (!(await this.#config.setPluginEnabled(name, isEnabled))) throw new AppError('NOT_FOUND');
  }

  async delete(name: string): Promise<void> {
    if (!(await this.#config.deletePlugin(name))) throw new AppError('NOT_FOUND');
  }
}
