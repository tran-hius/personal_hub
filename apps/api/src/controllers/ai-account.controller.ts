import type {
  AiService,
  ChooseAiServiceInput,
  SaveAssistantKeyInput,
  SaveAssistantModelInput,
} from '@personal-hub/shared';
import type { Response } from 'express';
import type { AssistantKeyService } from '../services/assistant-key.service.ts';
import type { ShowSettings } from './show-settings.ts';

/** Dịch vụ, khóa và model của trợ lý. */
export class AiAccountController {
  readonly #key: AssistantKeyService;
  readonly #show: ShowSettings;

  constructor(key: AssistantKeyService, show: ShowSettings) {
    this.#key = key;
    this.#show = show;
  }

  async chooseService({ service }: ChooseAiServiceInput, res: Response): Promise<void> {
    await this.#key.chooseService(service);
    await this.#show(res);
  }

  async listModels(service: AiService, res: Response): Promise<void> {
    res.json({ data: await this.#key.listModels(service) });
  }

  async saveKey(
    service: AiService,
    { apiKey }: SaveAssistantKeyInput,
    res: Response,
  ): Promise<void> {
    await this.#key.save(service, apiKey);
    await this.#show(res);
  }

  async removeKey(service: AiService, res: Response): Promise<void> {
    await this.#key.remove(service);
    await this.#show(res);
  }

  async chooseModel(
    service: AiService,
    { model }: SaveAssistantModelInput,
    res: Response,
  ): Promise<void> {
    await this.#key.chooseModel(service, model);
    await this.#show(res);
  }
}
