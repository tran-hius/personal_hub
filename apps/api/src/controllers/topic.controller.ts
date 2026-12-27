import type { ReorderTopicsInput, TopicInput } from '@personal-hub/shared';
import type { Response } from 'express';
import type { TopicService } from '../services/topic.service.ts';

export class TopicController {
  readonly #topics: TopicService;

  constructor(topics: TopicService) {
    this.#topics = topics;
  }

  async list(res: Response): Promise<void> {
    res.json({ data: await this.#topics.list() });
  }

  async create({ name }: TopicInput, res: Response): Promise<void> {
    res.status(201).json({ data: await this.#topics.create(name) });
  }

  async rename(id: string, { name }: TopicInput, res: Response): Promise<void> {
    res.json({ data: await this.#topics.rename(id, name) });
  }

  async remove(id: string, res: Response): Promise<void> {
    await this.#topics.remove(id);
    res.status(204).end();
  }

  async reorder({ topicIds }: ReorderTopicsInput, res: Response): Promise<void> {
    res.json({ data: await this.#topics.reorder(topicIds) });
  }
}
