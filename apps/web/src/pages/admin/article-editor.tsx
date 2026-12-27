import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { adminMeta } from '../../components/admin-meta.ts';
import { QueryState } from '../../components/query-state.tsx';
import { ArticleEditor } from '../../features/editor/article-editor.tsx';
import { isApiError } from '../../services/api-error.ts';
import { articlesApi } from '../../services/articles-api.ts';

export const meta = adminMeta('Editor');

const Missing = ({ children }: { children: string }) => (
  <div className="grid justify-items-start gap-3">
    <p>{children}</p>
    <Link to="/admin/articles" className="text-link underline">
      Back to posts
    </Link>
  </div>
);

export default function ArticleEditorPage() {
  const { id = '' } = useParams();
  // Luôn lấy bản mới nhất khi mở bài, và không tự tải lại trong lúc đang viết.
  const query = useQuery({
    queryKey: ['article-editor', id],
    queryFn: () => articlesApi.get(id),
    gcTime: 0,
    staleTime: Infinity,
  });
  if (isApiError(query.error, 'NOT_FOUND')) return <Missing>This post wasn't found.</Missing>;
  if (isApiError(query.error, 'ARTICLE_IN_TRASH'))
    return <Missing>This post is in the trash. Restore it to edit it.</Missing>;
  return (
    <QueryState query={query}>
      {(article) => <ArticleEditor key={article.id} initial={article} />}
    </QueryState>
  );
}
