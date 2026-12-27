import type { AiService } from '@personal-hub/shared';
import type {
  AssistantConfig,
  Plugin,
  Skill,
  StoredAccount,
} from '../entities/assistant-config.ts';

export interface AssistantConfigRepository {
  find(): Promise<AssistantConfig>;
  chooseService(service: AiService): Promise<void>;
  /** Chỉ đổi đúng các trường được đưa vào, của đúng một dịch vụ. */
  updateAccount(service: AiService, change: Partial<StoredAccount>): Promise<void>;
  insertSkill(skill: Skill): Promise<void>;
  /** Trả về `false` nếu không còn kỹ năng này. */
  saveSkill(skill: Skill): Promise<boolean>;
  deleteSkill(id: string): Promise<boolean>;
  /** Thay trọn plugin cùng tên và các kỹ năng của nó, trong một lần ghi. */
  savePlugin(plugin: Plugin, skills: Skill[]): Promise<void>;
  /** Bật hoặc tắt mọi kỹ năng của plugin. Trả về `false` nếu không còn plugin này. */
  setPluginEnabled(name: string, isEnabled: boolean): Promise<boolean>;
  deletePlugin(name: string): Promise<boolean>;
}
