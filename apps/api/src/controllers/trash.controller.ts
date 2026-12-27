import type { ListTrashQuery, PurgeArticleInput } from '@personal-hub/shared';
import type { Response } from 'express';
import type { ArticleRef } from '../services/article-change.service.ts';
import type { TrashService } from '../services/trash.service.ts';

export class TrashController {
  readonly #trash: TrashService;

  constructor(trash: TrashService) {
    this.#trash = trash;
  }

  async list({ page, pageSize }: ListTrashQuery, res: Response): Promise<void> {
    const { items, total, serverTime } = await this.#trash.list({ page, pageSize });
    res.json({ data: items, meta: { page, pageSize, total, serverTime } });
  }

  async moveToTrash(ref: ArticleRef, res: Response): Promise<void> {
    res.json({ data: await this.#trash.moveToTrash(ref) });
  }

  async restore(ref: ArticleRef, res: Response): Promise<void> {
    res.json({ data: await this.#trash.restore(ref) });
  }

  async purge(id: string, input: PurgeArticleInput, res: Response): Promise<void> {
    await this.#trash.purge(id, input);
    res.status(204).end();
  }
}
