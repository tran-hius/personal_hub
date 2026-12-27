import type { UpdateSettingsInput } from '@personal-hub/shared';
import type { Response } from 'express';
import type { SettingsService } from '../services/settings.service.ts';

export class SettingsController {
  readonly #settings: SettingsService;

  constructor(settings: SettingsService) {
    this.#settings = settings;
  }

  async show(res: Response): Promise<void> {
    res.json({ data: await this.#settings.get() });
  }

  async update(input: UpdateSettingsInput, res: Response): Promise<void> {
    res.json({ data: await this.#settings.update(input) });
  }
}
