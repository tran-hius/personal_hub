import type { PublishIssue } from '@personal-hub/shared';
import { analyzeMarkdown, type MarkdownAnalysis } from '@personal-hub/shared/markdown';
import { temporarySlug, type Article } from '../entities/article.ts';
import type { ImageStorage } from '../interfaces/image-storage.ts';
import { AppError } from '../utils/app-error.ts';

const REQUIRED_FIELDS = ['title', 'excerpt', 'content'] as const;
/** Tên và mô tả của ghi chú do máy chủ tự đặt, và mô tả có thể trống khi ghi chú chỉ có một câu. */
const REQUIRED_IN_NOTES = ['content'] as const;

/** Điều kiện để người đọc được thấy một bài. Kiểm tra lúc đăng và mỗi lần lưu bài đang đăng. */
export class PublishCheckService {
  readonly #storage: ImageStorage;

  constructor(storage: ImageStorage) {
    this.#storage = storage;
  }

  /** Báo tất cả lỗi trong một lần, để không phải sửa từng lỗi rồi bấm lại. */
  assertPublishable(article: Article): void {
    const issues = [
      ...missingFields(article),
      ...slugIssues(article),
      ...this.#contentIssues(article),
    ];
    if (issues.length > 0) throw new AppError('ARTICLE_NOT_PUBLISHABLE', issues);
  }

  #contentIssues({ content, references, mediaIds }: Article): PublishIssue[] {
    const { citations, images } = analyze(content);
    const knownKeys = new Set(references.map(({ key }) => key));
    const isOwnImage = (url: string) => {
      const mediaId = this.#storage.mediaIdOf(url);
      return mediaId !== null && mediaIds.includes(mediaId);
    };
    const issues: PublishIssue[] = [
      ...citations
        .filter(({ key }) => !knownKeys.has(key))
        .map(({ line }) => ({ field: 'content', issue: 'CITATION_UNKNOWN', line }) as const),
      ...images
        .filter(({ url }) => !isOwnImage(url))
        .map(({ line }) => ({ field: 'content', issue: 'IMAGE_NOT_ALLOWED', line }) as const),
    ];
    return issues.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
  }
}

/** Nội dung lồng nhau hàng nghìn tầng làm tràn bộ phân tích. Đó là lỗi của nội dung, không phải của máy chủ. */
function analyze(content: string): MarkdownAnalysis {
  try {
    return analyzeMarkdown(content);
  } catch {
    throw new AppError('VALIDATION_FAILED', [{ field: 'content', issue: 'INVALID_FORMAT' }]);
  }
}

const missingFields = (article: Article): PublishIssue[] =>
  (article.type === 'note' ? REQUIRED_IN_NOTES : REQUIRED_FIELDS)
    .filter((field) => article[field].trim() === '')
    .map((field) => ({
      field,
      issue: 'REQUIRED',
      line: null,
    }));

/** Ghi chú trống chưa có slug vì chưa có chữ nào. Báo thiếu nội dung là đủ. */
const slugIssues = ({ id, slug, type }: Article): PublishIssue[] =>
  slug === temporarySlug(id) && type !== 'note'
    ? [{ field: 'slug', issue: 'SLUG_INVALID', line: null }]
    : [];
