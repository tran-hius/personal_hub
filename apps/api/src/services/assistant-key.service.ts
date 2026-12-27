import {
  issuerOfKey,
  type AiAccount,
  type AiService,
  type AssistantModel,
  type AssistantSettings,
} from '@personal-hub/shared';
import type { StoredAccount } from '../entities/assistant-config.ts';
import type { AssistantConfigRepository } from '../interfaces/assistant-config-repository.ts';
import {
  LanguageModelError,
  type AiDefaults,
  type LanguageModel,
  type LanguageModelProviders,
} from '../interfaces/language-model.ts';
import { AppError } from '../utils/app-error.ts';
import type { SecretBox } from '../utils/secret-box.ts';

type Dependencies = {
  config: AssistantConfigRepository;
  providers: LanguageModelProviders;
  box: SecretBox;
  /** Khóa trong `.env` và model mặc định. Những gì nhập ở trang quản trị được ưu tiên hơn. */
  defaults: AiDefaults;
};
type OpenedAccount = Pick<AiAccount, 'keySource' | 'model'> & { apiKey: string | null };

const DEFAULT_SERVICE: AiService = 'gemini';

/** Dịch vụ, khóa và model của trợ lý. Khóa chỉ rời khỏi đây để gửi tới chính dịch vụ của nó. */
export class AssistantKeyService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async info(): Promise<Pick<AssistantSettings, 'service' | 'accounts'>> {
    const { service, accounts } = await this.#dependencies.config.find();
    const view = (name: AiService): AiAccount => {
      const { apiKey, keySource, model } = this.#open(name, accounts[name]);
      return { keySource, keyHint: apiKey?.slice(-4) ?? null, model };
    };
    return {
      service: service ?? DEFAULT_SERVICE,
      accounts: { gemini: view('gemini'), claude: view('claude') },
    };
  }

  /** `null` khi dịch vụ đang chọn chưa có khóa. */
  async openModel(): Promise<LanguageModel | null> {
    const { config, providers } = this.#dependencies;
    const { service: chosen, accounts } = await config.find();
    const service = chosen ?? DEFAULT_SERVICE;
    const { apiKey, model } = this.#open(service, accounts[service]);
    return apiKey === null ? null : providers[service].open({ apiKey, model });
  }

  async chooseService(service: AiService): Promise<void> {
    await this.#dependencies.config.chooseService(service);
  }

  async listModels(service: AiService): Promise<AssistantModel[]> {
    const { accounts } = await this.#dependencies.config.find();
    const { apiKey } = this.#open(service, accounts[service]);
    if (apiKey === null) throw new AppError('ASSISTANT_NOT_CONFIGURED');
    return this.#ask(service, apiKey);
  }

  /**
   * Thử khóa với chính dịch vụ rồi mới lưu, để không phải đợi tới lúc chat mới biết là sai.
   * Khóa vừa nhập là khóa chủ trang muốn dùng, nên trợ lý chuyển sang dịch vụ đó luôn.
   */
  async save(service: AiService, apiKey: string): Promise<void> {
    if ((issuerOfKey(apiKey) ?? service) !== service) throw new AppError('ASSISTANT_KEY_MISPLACED');
    await this.#ask(service, apiKey);
    const { config, box } = this.#dependencies;
    const change = { sealedKey: box.seal(apiKey), keyHint: apiKey.slice(-4) };
    await config.updateAccount(service, change);
    await config.chooseService(service);
  }

  async remove(service: AiService): Promise<void> {
    await this.#dependencies.config.updateAccount(service, { sealedKey: null, keyHint: null });
  }

  async chooseModel(service: AiService, model: string): Promise<void> {
    await this.#dependencies.config.updateAccount(service, { model });
  }

  async #ask(service: AiService, apiKey: string): Promise<AssistantModel[]> {
    try {
      return await this.#dependencies.providers[service].listModels(apiKey);
    } catch (error) {
      const isRejected = error instanceof LanguageModelError && error.reason === 'key';
      throw new AppError(isRejected ? 'ASSISTANT_KEY_REJECTED' : 'UPSTREAM_FAILED');
    }
  }

  #open(service: AiService, { sealedKey, model: chosen }: StoredAccount): OpenedAccount {
    const fallback = this.#dependencies.defaults[service];
    const model = chosen ?? fallback.model;
    const saved = sealedKey === null ? null : this.#dependencies.box.open(sealedKey);
    if (saved !== null) return { apiKey: saved, keySource: 'saved', model };
    return { apiKey: fallback.apiKey, keySource: fallback.apiKey === null ? null : 'env', model };
  }
}
