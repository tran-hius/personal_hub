import type { Response } from 'express';
import type { ArticleService } from '../services/article.service.ts';
import type { RevisionService } from '../services/revision.service.ts';

export class RevisionController {
  readonly #articles: ArticleService;
  readonly #revisions: RevisionService;

  constructor(articles: ArticleService, revisions: RevisionService) {
    this.#articles = articles;
    this.#revisions = revisions;
  }

  async list(articleId: string, res: Response): Promise<void> {
    await this.#articles.assertEditable(articleId);
    res.json({ data: await this.#revisions.list(articleId) });
  }

  async show(articleId: string, revisionId: string, res: Response): Promise<void> {
    await this.#articles.assertEditable(articleId);
    res.json({ data: await this.#revisions.get(articleId, revisionId) });
  }
}
