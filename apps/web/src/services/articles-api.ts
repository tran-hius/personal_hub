import type {
  AdminArticle,
  ArticleListItem,
  ArticleStatus,
  ArticleType,
  CreateArticleInput,
  PageMeta,
  Revision,
  RevisionItem,
  TrashItem,
  UpdateArticleInput,
} from '@personal-hub/shared';
import { adminData, adminRequest } from './admin-request.ts';

export type ArticleAction =
  'publish' | 'unpublish' | 'pin' | 'unpin' | 'mark-ready' | 'unmark-ready';
export type ArticleFilter = {
  page: number;
  pageSize?: number | undefined;
  status?: ArticleStatus | undefined;
  type?: ArticleType | undefined;
  topicId?: string | undefined;
};
type ArticleRef = { id: string; version: number };

function toQuery(filter: ArticleFilter): string {
  const entries = Object.entries(filter).filter(([, value]) => value !== undefined);
  return new URLSearchParams(entries.map(([name, value]) => [name, String(value)])).toString();
}

const MAX_PAGE_SIZE = 100;

/** Mọi bài ngoài thùng rác, đọc lần lượt từng trang vì một lần gọi chỉ lấy được 100 bài. */
async function listAll(): Promise<ArticleListItem[]> {
  const items: ArticleListItem[] = [];
  for (let page = 1; ; page++) {
    const { data, meta } = await articlesApi.list({ page, pageSize: MAX_PAGE_SIZE });
    items.push(...data);
    if (data.length === 0 || page * MAX_PAGE_SIZE >= meta.total) return items;
  }
}

export const articlesApi = {
  listAll,
  list: (filter: ArticleFilter) =>
    adminRequest<{ data: ArticleListItem[]; meta: PageMeta }>(
      'GET',
      `/articles?${toQuery(filter)}`,
    ),
  get: (id: string) => adminData<AdminArticle>('GET', `/articles/${id}`),
  create: (input: CreateArticleInput) => adminData<AdminArticle>('POST', '/articles', input),
  update: (id: string, input: UpdateArticleInput) =>
    adminData<AdminArticle>('PATCH', `/articles/${id}`, input),
  act: ({ id, version }: ArticleRef, action: ArticleAction) =>
    adminData<AdminArticle>('POST', `/articles/${id}/${action}`, { version }),
  revisions: (id: string) => adminData<RevisionItem[]>('GET', `/articles/${id}/revisions`),
  revision: (id: string, revisionId: string) =>
    adminData<Revision>('GET', `/articles/${id}/revisions/${revisionId}`),
  moveToTrash: ({ id, version }: ArticleRef) =>
    adminData<TrashItem>('POST', `/articles/${id}/trash`, { version }),
};

export const trashApi = {
  list: (page: number) =>
    adminRequest<{ data: TrashItem[]; meta: PageMeta & { serverTime: string } }>(
      'GET',
      `/trash?page=${page}`,
    ),
  restore: ({ id, version }: ArticleRef) =>
    adminData<AdminArticle>('POST', `/trash/${id}/restore`, { version }),
  purge: ({ id, version }: ArticleRef, password: string) =>
    adminRequest<undefined>('POST', `/trash/${id}/purge`, { version, password }),
};
