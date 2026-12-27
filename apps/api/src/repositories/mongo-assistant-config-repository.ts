import type { AiService } from '@personal-hub/shared';
import { ObjectId, type Collection, type Db } from 'mongodb';
import {
  EMPTY_ACCOUNT,
  EMPTY_CONFIG,
  type AssistantConfig,
  type Plugin,
  type Skill,
  type StoredAccount,
} from '../entities/assistant-config.ts';
import type { AssistantConfigRepository } from '../interfaces/assistant-config-repository.ts';

const CONFIG_ID = 'writer';
/** Kỹ năng lưu trước khi có plugin thì không có trường `plugin`. */
type SkillDocument = Omit<Skill, 'id' | 'plugin'> & { id: ObjectId; plugin?: string | null };
/** Bản đầu chỉ có Gemini, và khóa nằm ngay ở tầng ngoài. Khóa đã nhập lúc đó vẫn phải dùng được. */
type ConfigDocument = Partial<StoredAccount> & {
  _id: typeof CONFIG_ID;
  service?: AiService;
  accounts?: Partial<Record<AiService, Partial<StoredAccount>>>;
  plugins?: Plugin[];
  skills?: SkillDocument[];
};

const toDocument = ({ id, ...skill }: Skill): SkillDocument => ({ id: new ObjectId(id), ...skill });

/** Một document duy nhất, vì chỉ có một trợ lý và vài kỹ năng. */
export class MongoAssistantConfigRepository implements AssistantConfigRepository {
  readonly #collection: Collection<ConfigDocument>;

  constructor(db: Db) {
    this.#collection = db.collection('assistant_config');
  }

  async find(): Promise<AssistantConfig> {
    const document = await this.#collection.findOne({ _id: CONFIG_ID });
    if (!document) return EMPTY_CONFIG;
    const { service = null, accounts = {}, plugins = [], skills = [], ...first } = document;
    const { sealedKey = null, keyHint = null, model = null } = first;
    return {
      service,
      accounts: {
        gemini: { sealedKey, keyHint, model, ...accounts.gemini },
        claude: { ...EMPTY_ACCOUNT, ...accounts.claude },
      },
      plugins,
      skills: skills.map(({ id, plugin = null, ...skill }) => ({
        id: id.toHexString(),
        plugin,
        ...skill,
      })),
    };
  }

  async chooseService(service: AiService): Promise<void> {
    await this.#collection.updateOne({ _id: CONFIG_ID }, { $set: { service } }, { upsert: true });
  }

  async updateAccount(service: AiService, change: Partial<StoredAccount>): Promise<void> {
    const fields = Object.entries(change).map(([name, value]) => [
      `accounts.${service}.${name}`,
      value,
    ]);
    const isReplacingFirstKey = service === 'gemini' && change.sealedKey !== undefined;
    await this.#collection.updateOne(
      { _id: CONFIG_ID },
      {
        $set: Object.fromEntries(fields) as Record<string, string | null>,
        // Khóa của bản đầu nằm ở tầng ngoài. Gỡ hay thay khóa thì xóa hẳn nó, không chỉ che đi.
        ...(isReplacingFirstKey && { $unset: { sealedKey: '' as const, keyHint: '' as const } }),
      },
      { upsert: true },
    );
  }

  async insertSkill(skill: Skill): Promise<void> {
    await this.#collection.updateOne(
      { _id: CONFIG_ID },
      { $push: { skills: toDocument(skill) } },
      { upsert: true },
    );
  }

  async saveSkill(skill: Skill): Promise<boolean> {
    const { matchedCount } = await this.#collection.updateOne(
      { _id: CONFIG_ID, 'skills.id': new ObjectId(skill.id) },
      { $set: { 'skills.$': toDocument(skill) } },
    );
    return matchedCount === 1;
  }

  async deleteSkill(id: string): Promise<boolean> {
    const { modifiedCount } = await this.#collection.updateOne(
      { _id: CONFIG_ID },
      { $pull: { skills: { id: new ObjectId(id) } } },
    );
    return modifiedCount === 1;
  }

  async savePlugin(plugin: Plugin, skills: Skill[]): Promise<void> {
    const keepOthers = (list: string, field: string) => ({
      $filter: {
        input: { $ifNull: [`$${list}`, []] },
        as: 'item',
        cond: { $ne: [`$$item.${field}`, plugin.name] },
      },
    });
    // `$literal` để chữ bắt đầu bằng dấu `$` trong một kỹ năng không bị hiểu là tên trường.
    const added = { plugins: [plugin], skills: skills.map(toDocument) };
    await this.#collection.updateOne(
      { _id: CONFIG_ID },
      [
        {
          $set: {
            plugins: {
              $concatArrays: [keepOthers('plugins', 'name'), { $literal: added.plugins }],
            },
            skills: { $concatArrays: [keepOthers('skills', 'plugin'), { $literal: added.skills }] },
          },
        },
      ],
      { upsert: true },
    );
  }

  async setPluginEnabled(name: string, isEnabled: boolean): Promise<boolean> {
    const { matchedCount } = await this.#collection.updateOne(
      { _id: CONFIG_ID, 'plugins.name': name },
      { $set: { 'skills.$[skill].isEnabled': isEnabled } },
      { arrayFilters: [{ 'skill.plugin': name }] },
    );
    return matchedCount === 1;
  }

  async deletePlugin(name: string): Promise<boolean> {
    const { modifiedCount } = await this.#collection.updateOne(
      { _id: CONFIG_ID },
      { $pull: { plugins: { name }, skills: { plugin: name } } },
    );
    return modifiedCount === 1;
  }
}
