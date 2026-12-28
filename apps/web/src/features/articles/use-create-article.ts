import type { CreateArticleInput } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { articlesApi } from '../../services/articles-api.ts';
import { useRefreshArticles } from './use-refresh-articles.ts';

/** Tạo một bài nháp, trống hoặc từ một mẫu, rồi mở trình soạn. */
export function useCreateArticle() {
  const navigate = useNavigate();
  const refreshArticles = useRefreshArticles();
  return useMutation({
    mutationFn: async (input: CreateArticleInput) => {
      const { id } = await articlesApi.create(input);
      void refreshArticles();
      await navigate(`/admin/articles/${id}`);
    },
  });
}
