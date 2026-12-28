import type {
  CreateArticleInput,
  ListArticlesQuery,
  UpdateArticleInput,
} from '@personal-hub/shared';
import type { Response } from 'express';
import type { ArticleCreationService } from '../services/article-creation.service.ts';
import type { ArticleService } from '../services/article.service.ts';

export class ArticleController {
  readonly #articles: ArticleService;
  readonly #creation: ArticleCreationService;

  constructor(articles: ArticleService, creation: ArticleCreationService) {
    this.#articles = articles;
    this.#creation = creation;
  }

  async list(query: ListArticlesQuery, res: Response): Promise<void> {
    const { items, total } = await this.#articles.list(query);
    res.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
  }

  async show(id: string, res: Response): Promise<void> {
    res.json({ data: await this.#articles.get(id) });
  }

  async create(input: CreateArticleInput, res: Response): Promise<void> {
    res.status(201).json({ data: await this.#creation.create(input) });
  }

  async update(id: string, input: UpdateArticleInput, res: Response): Promise<void> {
    res.json({ data: await this.#articles.update(id, input) });
  }
}
