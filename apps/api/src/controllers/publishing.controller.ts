import type { Response } from 'express';
import type { ArticleRef } from '../services/article-change.service.ts';
import type { PublishingService } from '../services/publishing.service.ts';

export class PublishingController {
  readonly #publishing: PublishingService;

  constructor(publishing: PublishingService) {
    this.#publishing = publishing;
  }

  async publish(ref: ArticleRef, res: Response): Promise<void> {
    res.json({ data: await this.#publishing.publish(ref) });
  }

  async unpublish(ref: ArticleRef, res: Response): Promise<void> {
    res.json({ data: await this.#publishing.unpublish(ref) });
  }

  async markReady(ref: ArticleRef, isReady: boolean, res: Response): Promise<void> {
    res.json({ data: await this.#publishing.markReady(ref, isReady) });
  }

  async pin(ref: ArticleRef, res: Response): Promise<void> {
    res.json({ data: await this.#publishing.pin(ref) });
  }

  async unpin(ref: ArticleRef, res: Response): Promise<void> {
    res.json({ data: await this.#publishing.unpin(ref) });
  }
}
