import type { TermInput } from '@personal-hub/shared';
import type { Response } from 'express';
import type { GlossaryService } from '../services/glossary.service.ts';

export class GlossaryController {
  readonly #glossary: GlossaryService;

  constructor(glossary: GlossaryService) {
    this.#glossary = glossary;
  }

  async list(res: Response): Promise<void> {
    res.json({ data: await this.#glossary.list() });
  }

  async add(input: TermInput, res: Response): Promise<void> {
    res.status(201).json({ data: await this.#glossary.add(input) });
  }

  async edit(id: string, input: TermInput, res: Response): Promise<void> {
    res.json({ data: await this.#glossary.edit(id, input) });
  }

  async remove(id: string, res: Response): Promise<void> {
    await this.#glossary.remove(id);
    res.status(204).end();
  }
}
