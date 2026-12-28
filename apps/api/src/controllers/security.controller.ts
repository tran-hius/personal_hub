import type { ListAlertsQuery, MarkAlertsReadInput } from '@personal-hub/shared';
import type { Response } from 'express';
import type { SecurityService } from '../services/security.service.ts';

export class SecurityController {
  readonly #security: SecurityService;

  constructor(security: SecurityService) {
    this.#security = security;
  }

  async summary(address: string, res: Response): Promise<void> {
    res.json({ data: await this.#security.summarize(address) });
  }

  async list(query: ListAlertsQuery, res: Response): Promise<void> {
    const { items, total } = await this.#security.list(query);
    res.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
  }

  async markRead({ ids }: MarkAlertsReadInput, res: Response): Promise<void> {
    await this.#security.markRead(ids);
    res.status(204).end();
  }

  async sendTest(res: Response): Promise<void> {
    res.json({ data: await this.#security.sendTest() });
  }
}
