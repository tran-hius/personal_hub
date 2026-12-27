import type { AiService } from '@personal-hub/shared';
import {
  EMPTY_CONFIG,
  type AssistantConfig,
  type Plugin,
  type Skill,
  type StoredAccount,
} from '../../src/entities/assistant-config.ts';
import type { AssistantConfigRepository } from '../../src/interfaces/assistant-config-repository.ts';

export class InMemoryAssistantConfigRepository implements AssistantConfigRepository {
  config: AssistantConfig = EMPTY_CONFIG;

  find = () => Promise.resolve(this.config);

  chooseService = (service: AiService) => {
    this.config = { ...this.config, service };
    return Promise.resolve();
  };

  updateAccount = (service: AiService, change: Partial<StoredAccount>) => {
    const { accounts } = this.config;
    const account = { ...accounts[service], ...change };
    this.config = { ...this.config, accounts: { ...accounts, [service]: account } };
    return Promise.resolve();
  };

  insertSkill = (skill: Skill) => {
    this.#setSkills([...this.config.skills, skill]);
    return Promise.resolve();
  };

  saveSkill = (skill: Skill) => {
    const isKnown = this.config.skills.some(({ id }) => id === skill.id);
    this.#setSkills(this.config.skills.map((saved) => (saved.id === skill.id ? skill : saved)));
    return Promise.resolve(isKnown);
  };

  deleteSkill = (id: string) => {
    const kept = this.config.skills.filter((skill) => skill.id !== id);
    const wasKnown = kept.length < this.config.skills.length;
    this.#setSkills(kept);
    return Promise.resolve(wasKnown);
  };

  savePlugin = (plugin: Plugin, skills: Skill[]) => {
    this.#dropPlugin(plugin.name);
    this.config = {
      ...this.config,
      plugins: [...this.config.plugins, plugin],
      skills: [...this.config.skills, ...skills],
    };
    return Promise.resolve();
  };

  setPluginEnabled = (name: string, isEnabled: boolean) => {
    this.#setSkills(
      this.config.skills.map((skill) => (skill.plugin === name ? { ...skill, isEnabled } : skill)),
    );
    return Promise.resolve(this.config.plugins.some((plugin) => plugin.name === name));
  };

  deletePlugin = (name: string) => Promise.resolve(this.#dropPlugin(name));

  #dropPlugin(name: string): boolean {
    const plugins = this.config.plugins.filter((plugin) => plugin.name !== name);
    const wasKnown = plugins.length < this.config.plugins.length;
    this.config = { ...this.config, plugins };
    this.#setSkills(this.config.skills.filter((skill) => skill.plugin !== name));
    return wasKnown;
  }

  #setSkills(skills: Skill[]): void {
    this.config = { ...this.config, skills };
  }
}
