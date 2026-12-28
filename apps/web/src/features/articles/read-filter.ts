import type { ArticleFilter } from '../../services/articles-api.ts';

const oneOf = <T extends string>(value: string | null, allowed: readonly T[]) =>
  allowed.find((candidate) => candidate === value);

/** Đọc bộ lọc từ đường dẫn. Giá trị lạ thì bỏ qua, vì đường dẫn sửa bằng tay được. */
export function readFilter(params: URLSearchParams): ArticleFilter {
  const page = Number(params.get('page'));
  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    status: oneOf(params.get('status'), ['draft', 'published']),
    type: oneOf(params.get('type'), ['post', 'note', 'project']),
    topicId: /^[0-9a-f]{24}$/.exec(params.get('topicId') ?? '')?.[0],
  };
}
