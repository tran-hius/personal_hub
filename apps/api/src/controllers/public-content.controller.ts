import type { ListPublicArticlesQuery, Snapshot } from '@personal-hub/shared';
import type { Response } from 'express';
import type { PublicContentService } from '../services/public-content.service.ts';

export class PublicContentController {
  readonly #content: PublicContentService;
  #serialized: { snapshot: Snapshot; body: Buffer } | null = null;

  constructor(content: PublicContentService) {
    this.#content = content;
  }

  async listArticles(query: ListPublicArticlesQuery, res: Response): Promise<void> {
    const { items, total } = await this.#content.listArticles(query);
    res.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
  }

  async showArticle(slug: string, res: Response): Promise<void> {
    res.json({ data: await this.#content.getArticle(slug) });
  }

  async listTopics(res: Response): Promise<void> {
    res.json({ data: await this.#content.listTopics() });
  }

  async showSite(res: Response): Promise<void> {
    res.json({ data: await this.#content.getSite() });
  }

  async showSnapshot(res: Response): Promise<void> {
    const snapshot = await this.#content.getSnapshot();
    // Bản này nặng nhiều MB. Mọi người gọi dùng chung một vùng nhớ, thay vì mỗi người một bản.
    if (this.#serialized?.snapshot !== snapshot)
      this.#serialized = { snapshot, body: Buffer.from(JSON.stringify({ data: snapshot })) };
    const { contentVersion, generatedAt } = snapshot;
    // Có sẵn ETag thì Express không phải tính lại từ toàn bộ nội dung ở mỗi lần gọi.
    res.set('ETag', `"${contentVersion}-${generatedAt}"`).type('json').send(this.#serialized.body);
  }
}
