import { toSlug, type UpdateArticleInput } from '@personal-hub/shared';
import { noteSummary } from '@personal-hub/shared/markdown';
import type { Article } from '../entities/article.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import { AppError } from '../utils/app-error.ts';
import type { ArticleSlugService } from './article-slug.service.ts';
import type { MediaLinkService } from './media-link.service.ts';

type Input = Omit<UpdateArticleInput, 'version'>;
type Derived = Pick<Article, 'slug' | 'mediaIds'> & Partial<Pick<Article, 'title' | 'excerpt'>>;

/** Nội dung lồng nhau hàng nghìn tầng làm tràn bộ phân tích. Đó là lỗi của nội dung, không phải của máy chủ. */
function summaryOf(content: string) {
  try {
    return noteSummary(content);
  } catch {
    throw new AppError('VALIDATION_FAILED', [{ field: 'content', issue: 'INVALID_FORMAT' }]);
  }
}

/** Ghi chú chỉ có biểu tượng thì tên không tạo được địa chỉ, mà người viết cũng không có ô để tự đặt. */
const titleForSlug = (type: Article['type'], title: string) =>
  type === 'note' && title !== '' && toSlug(title, 1) === '' ? 'Note' : title;

/** Các trường đi theo những gì người viết vừa sửa, nên không ai phải điền tay. */
export class ArticleFieldsService {
  readonly #slugs: ArticleSlugService;
  readonly #mediaLinks: MediaLinkService;

  constructor(slugs: ArticleSlugService, mediaLinks: MediaLinkService) {
    this.#slugs = slugs;
    this.#mediaLinks = mediaLinks;
  }

  /** Tên và mô tả của ghi chú theo nội dung, slug theo tiêu đề, danh sách ảnh theo nội dung và ảnh bìa. */
  async derive(current: Article, input: Input, transaction: Transaction): Promise<Derived> {
    const next = { ...current, ...input };
    const summary = next.type === 'note' ? summaryOf(next.content) : null;
    const title = titleForSlug(next.type, summary?.title ?? next.title);
    const named = { ...current, title: titleForSlug(current.type, current.title) };
    const slug = input.slug ?? (await this.#slugs.forTitle(named, title, transaction));
    const texts = [next.content, ...next.references.flatMap(({ url }) => url ?? [])];
    const { coverMediaId } = next;
    const previousIds = current.mediaIds;
    const mediaIds = await this.#mediaLinks.link({ texts, coverMediaId, previousIds }, transaction);
    return { ...summary, slug, mediaIds };
  }
}
