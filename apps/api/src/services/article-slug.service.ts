import { toSlug } from '@personal-hub/shared';
import { temporarySlug, type Article } from '../entities/article.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';

/** Chừa chỗ cho số thêm vào khi trùng. Slug dài tối đa 120 ký tự. */
const BASE_LENGTH = 110;

/** Chỉ tính số đuôi ngắn là số chống trùng. `tong-ket-2026` là slug chủ trang tự đặt. */
const isSlugOf = (slug: string, title: string) => {
  const base = toSlug(title, BASE_LENGTH);
  return base !== '' && slug.startsWith(base) && /^(?:-\d{1,2})?$/.test(slug.slice(base.length));
};

/** Slug tự đi theo tiêu đề cho tới khi chủ trang tự đặt, hoặc tới lần đăng đầu tiên. */
export class ArticleSlugService {
  readonly #articles: ArticleRepository;

  constructor(articles: ArticleRepository) {
    this.#articles = articles;
  }

  async forTitle(article: Article, title: string, transaction: Transaction): Promise<string> {
    const { id, slug, publishedAt } = article;
    const isAutomatic = slug === temporarySlug(id) || isSlugOf(slug, article.title);
    if (publishedAt || !isAutomatic || title === article.title) return slug;

    const base = toSlug(title, BASE_LENGTH);
    if (base === '') return temporarySlug(id);
    const taken = new Set(await this.#articles.findSlugs(base, id, transaction));
    let candidate = base;
    for (let number = 2; taken.has(candidate); number++) candidate = `${base}-${number}`;
    return candidate;
  }
}
