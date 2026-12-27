import type { Response } from 'express';
import type { CleanupService } from '../services/cleanup.service.ts';

export class CleanupController {
  readonly #cleanup: CleanupService;

  constructor(cleanup: CleanupService) {
    this.#cleanup = cleanup;
  }

  async run(res: Response): Promise<void> {
    res.json({ data: await this.#cleanup.run() });
  }
}
