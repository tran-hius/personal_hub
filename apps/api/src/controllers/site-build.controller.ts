import type { Response } from 'express';
import type { SiteBuildService } from '../services/site-build.service.ts';

export class SiteBuildController {
  readonly #siteBuild: SiteBuildService;

  constructor(siteBuild: SiteBuildService) {
    this.#siteBuild = siteBuild;
  }

  async show(res: Response): Promise<void> {
    res.json({ data: await this.#siteBuild.status() });
  }

  async request(res: Response): Promise<void> {
    await this.#siteBuild.request();
    res.status(202).json({ data: await this.#siteBuild.status() });
  }
}
