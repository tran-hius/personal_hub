import type { RecordViewInput, StatsQuery } from '@personal-hub/shared';
import type { Request, Response } from 'express';
import type { StatsService } from '../services/stats.service.ts';

export class StatsController {
  readonly #stats: StatsService;

  constructor(stats: StatsService) {
    this.#stats = stats;
  }

  async record(
    { slug, network, ...input }: RecordViewInput & { slug: string; network: string },
    req: Request,
    res: Response,
  ): Promise<void> {
    await this.#stats.record(slug, input, {
      network,
      userAgent: req.get('User-Agent'),
    });
    res.status(204).end();
  }

  async show({ days }: StatsQuery, res: Response): Promise<void> {
    res.json({ data: await this.#stats.summarize(days) });
  }
}
