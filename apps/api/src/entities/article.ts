import { isDeepStrictEqual } from 'node:util';
import type { ArticleStatus, ArticleType, Reference } from '@personal-hub/shared';
import { AppError } from '../utils/app-error.ts';

export type Article = {
  id: string;
  type: ArticleType;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverMediaId: string | null;
  topicIds: string[];
  /** Ảnh trong nội dung và ảnh bìa, để biết ảnh nào còn được dùng. */
  mediaIds: string[];
  references: Reference[];
  status: ArticleStatus;
  pinnedAt: Date | null;
  /** Bản nháp đã viết xong, chờ đăng. */
  isReady: boolean;
  /** Lần đăng đầu tiên. Đã có giá trị thì không đổi nữa, và slug cũng cố định từ đó. */
  publishedAt: Date | null;
  deletedAt: Date | null;
  purgeAt: Date | null;
  version: number;
  /** Bản đang lưu là do trình soạn tự lưu, chưa ai bấm lưu hay đăng. */
  isAutosaved: boolean;
  createdAt: Date;
  /** Ngày cập nhật người đọc thấy. Chỉ đổi khi sửa các phần trong `CONTENT_FIELDS`. */
  contentUpdatedAt: Date;
  updatedAt: Date;
};

/** Bài khi nằm trong danh sách: không kèm các phần nặng. */
export type ArticleHeader = Omit<Article, 'content' | 'references' | 'mediaIds'>;
export type Trashed<T> = T & { deletedAt: Date; purgeAt: Date };

type EditableField =
  | 'type'
  | 'title'
  | 'slug'
  | 'excerpt'
  | 'content'
  | 'coverMediaId'
  | 'topicIds'
  | 'references'
  | 'mediaIds';
export type ArticleEdit = Partial<Pick<Article, EditableField>>;

const CONTENT_FIELDS: ReadonlySet<string> = new Set<EditableField>([
  'title',
  'excerpt',
  'coverMediaId',
  'content',
  'references',
]);

const PROJECT_OUTLINE = `## What is this project?

## How did I make it?

## What did I learn?
`;

/** Slug giữ chỗ của bài chưa có tiêu đề. Theo mã bài nên nhiều nháp trống không trùng nhau. */
export const temporarySlug = (id: string) => `nhap-${id}`;

export function createArticle(id: string, type: ArticleType, now: Date): Article {
  return {
    id,
    type,
    slug: temporarySlug(id),
    title: '',
    excerpt: '',
    content: type === 'project' ? PROJECT_OUTLINE : '',
    coverMediaId: null,
    topicIds: [],
    mediaIds: [],
    references: [],
    status: 'draft',
    pinnedAt: null,
    isReady: false,
    publishedAt: null,
    deletedAt: null,
    purgeAt: null,
    version: 1,
    isAutosaved: false,
    createdAt: now,
    contentUpdatedAt: now,
    updatedAt: now,
  };
}

/** Người đọc có thấy bài này không. */
export const isPublic = ({ status, deletedAt }: Pick<Article, 'status' | 'deletedAt'>) =>
  status === 'published' && deletedAt === null;

export function assertNotInTrash({ deletedAt }: Pick<Article, 'deletedAt'>): void {
  if (deletedAt) throw new AppError('ARTICLE_IN_TRASH');
}

/** Mọi thay đổi của một bài đều đi qua đây, để phiên bản luôn tăng. */
export const withChange = <C extends Partial<Article>>(article: Article, change: C, now: Date) => ({
  ...article,
  isAutosaved: false,
  ...change,
  version: article.version + 1,
  updatedAt: now,
});

/** Trả về chính bài cũ khi không có gì khác, để lưu hai lần không làm tăng phiên bản. */
export function editArticle(
  article: Article,
  { isAutosave = false, ...edit }: ArticleEdit & { isAutosave?: boolean | undefined },
  now: Date,
): Article {
  assertNotInTrash(article);
  const changes = Object.entries(edit).filter(
    ([field, value]) =>
      value !== undefined && !isDeepStrictEqual(value, article[field as EditableField]),
  );
  if (changes.length === 0) return article;
  if (article.publishedAt && changes.some(([field]) => field === 'slug'))
    throw new AppError('SLUG_LOCKED');

  const contentChanged = changes.some(([field]) => CONTENT_FIELDS.has(field));
  return withChange(
    article,
    {
      ...Object.fromEntries(changes),
      isAutosaved: isAutosave,
      ...(contentChanged && { contentUpdatedAt: now }),
    },
    now,
  );
}
