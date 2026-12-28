import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRecentlyActive } from '../../components/use-recently-active.ts';
import { siteBuildApi } from '../../services/site-api.ts';
import { siteBuildKey } from '../articles/article-keys.ts';

const BUSY_MS = 20_000;
const UP_TO_DATE_MS = 5 * 60_000;

/** Hỏi thường xuyên hơn khi trang công khai chưa kịp cập nhật. */
export function useSiteBuild() {
  const isActive = useRecentlyActive();
  return useQuery({
    queryKey: siteBuildKey,
    queryFn: siteBuildApi.get,
    refetchInterval: ({ state }) =>
      isActive && (state.data?.state === 'up_to_date' ? UP_TO_DATE_MS : BUSY_MS),
  });
}

export function useRequestBuild() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: siteBuildApi.request,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: siteBuildKey });
    },
  });
}
