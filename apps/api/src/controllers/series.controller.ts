import type { CreateSeriesInput, UpdateSeriesInput } from '@personal-hub/shared';
import type { Response } from 'express';
import type { SeriesService } from '../services/series.service.ts';

export class SeriesController {
  readonly #series: SeriesService;

  constructor(series: SeriesService) {
    this.#series = series;
  }

  async list(res: Response): Promise<void> {
    res.json({ data: await this.#series.list() });
  }

  async create({ name }: CreateSeriesInput, res: Response): Promise<void> {
    res.status(201).json({ data: await this.#series.create(name) });
  }

  async update(id: string, input: UpdateSeriesInput, res: Response): Promise<void> {
    res.json({ data: await this.#series.update(id, input) });
  }

  async remove(id: string, res: Response): Promise<void> {
    await this.#series.remove(id);
    res.status(204).end();
  }
}
