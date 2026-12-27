import type {
  CreateArticleInput,
  ListArticlesQuery,
  UpdateArticleInput,
} from '@personal-hub/shared';
import type { Response } from 'express';
import type { ArticleService } from '../services/article.service.ts';

export class ArticleController {
  readonly #articles: ArticleService;

  constructor(articles: ArticleService) {
    this.#articles = articles;
  }

  async list(query: ListArticlesQuery, res: Response): Promise<void> {
    const { items, total } = await this.#articles.list(query);
    res.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
  }

  async show(id: string, res: Response): Promise<void> {
    res.json({ data: await this.#articles.get(id) });
  }

  async create({ type }: CreateArticleInput, res: Response): Promise<void> {
    res.status(201).json({ data: await this.#articles.create(type) });
  }

  async update(id: string, input: UpdateArticleInput, res: Response): Promise<void> {
    res.json({ data: await this.#articles.update(id, input) });
  }
}
