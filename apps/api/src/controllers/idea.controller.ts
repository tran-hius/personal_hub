import type { CreateIdeaInput } from '@personal-hub/shared';
import type { Response } from 'express';
import type { IdeaService } from '../services/idea.service.ts';

export class IdeaController {
  readonly #ideas: IdeaService;

  constructor(ideas: IdeaService) {
    this.#ideas = ideas;
  }

  async list(res: Response): Promise<void> {
    res.json({ data: await this.#ideas.list() });
  }

  async add({ text }: CreateIdeaInput, res: Response): Promise<void> {
    res.status(201).json({ data: await this.#ideas.add(text) });
  }

  async remove(id: string, res: Response): Promise<void> {
    await this.#ideas.remove(id);
    res.status(204).end();
  }

  async toDraft(id: string, res: Response): Promise<void> {
    res.status(201).json({ data: await this.#ideas.toDraft(id) });
  }
}
