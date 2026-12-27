import {
  MAX_SKILLS,
  type CreateSkillInput,
  type UpdateSkillInput,
  type WriterSkill,
} from '@personal-hub/shared';
import type { Skill } from '../entities/assistant-config.ts';
import type { AssistantConfigRepository } from '../interfaces/assistant-config-repository.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';

/** Hai kỹ năng trùng tên thì trợ lý không biết phải đọc cái nào. */
export function assertNamesDiffer(names: string[]): void {
  const unique = new Set(names.map((name) => name.toLowerCase()));
  if (unique.size < names.length) throw new AppError('SKILL_NAME_TAKEN');
}

const toView = (skill: Skill): WriterSkill => {
  const { id, name, plugin, description, content, isEnabled, updatedAt } = skill;
  return {
    id,
    name,
    plugin,
    description,
    content,
    isEnabled,
    updatedAt: updatedAt.toISOString(),
  };
};

/**
 * Các kỹ năng chủ trang thêm cho trợ lý. Mỗi kỹ năng là một bản hướng dẫn viết, không phải chương trình:
 * trợ lý đọc được nó, nhưng những việc trợ lý làm được vẫn do `Toolbox` quyết định.
 */
export class SkillService {
  readonly #config: AssistantConfigRepository;
  readonly #clock: Clock;

  constructor(config: AssistantConfigRepository, clock: Clock) {
    this.#config = config;
    this.#clock = clock;
  }

  list = async (): Promise<WriterSkill[]> => (await this.#config.find()).skills.map(toView);

  async listEnabled(): Promise<WriterSkill[]> {
    return (await this.list()).filter(({ isEnabled }) => isEnabled);
  }

  async create(input: CreateSkillInput): Promise<void> {
    const { skills } = await this.#config.find();
    if (skills.length >= MAX_SKILLS) throw new AppError('SKILL_LIMIT_REACHED');
    assertNamesDiffer([input.name, ...skills.map(({ name }) => name)]);
    const now = this.#clock();
    await this.#config.insertSkill({
      id: createId(now),
      ...input,
      plugin: null,
      isEnabled: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  async update(id: string, input: UpdateSkillInput): Promise<void> {
    const { skills } = await this.#config.find();
    const current = skills.find((skill) => skill.id === id);
    if (!current) throw new AppError('NOT_FOUND');
    const others = skills.filter((skill) => skill !== current);
    if (input.name !== undefined)
      assertNamesDiffer([input.name, ...others.map(({ name }) => name)]);
    const changes = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    ) as Partial<Skill>;
    const saved = await this.#config.saveSkill({
      ...current,
      ...changes,
      updatedAt: this.#clock(),
    });
    if (!saved) throw new AppError('NOT_FOUND');
  }

  async delete(id: string): Promise<void> {
    if (!(await this.#config.deleteSkill(id))) throw new AppError('NOT_FOUND');
  }
}
