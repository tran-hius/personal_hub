import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { ideasApi } from '../../services/ideas-api.ts';
import { useRefreshArticles } from '../articles/use-refresh-articles.ts';

export const ideasKey = ['ideas'] as const;

export const useIdeas = () => useQuery({ queryKey: ideasKey, queryFn: ideasApi.list });

function useRefreshIdeas() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ideasKey });
}

export const useAddIdea = () =>
  useMutation({ mutationFn: ideasApi.add, onSuccess: useRefreshIdeas() });

export const useRemoveIdea = () =>
  useMutation({ mutationFn: ideasApi.remove, onSuccess: useRefreshIdeas() });

/** Biến ý thành bài nháp rồi mở trình soạn. */
export function useDraftFromIdea() {
  const navigate = useNavigate();
  const refreshIdeas = useRefreshIdeas();
  const refreshArticles = useRefreshArticles();
  return useMutation({
    mutationFn: async (id: string) => {
      const article = await ideasApi.toDraft(id);
      void refreshIdeas();
      void refreshArticles();
      await navigate(`/admin/articles/${article.id}`);
    },
  });
}
