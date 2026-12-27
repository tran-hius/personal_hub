import type { Response } from 'express';
import type { HealthService } from '../services/health.service.ts';

export class HealthController {
  readonly #healthService: HealthService;

  constructor(healthService: HealthService) {
    this.#healthService = healthService;
  }

  async show(res: Response): Promise<void> {
    const health = await this.#healthService.check();
    res.status(health.status === 'ok' ? 200 : 503).json({ data: health });
  }
}
