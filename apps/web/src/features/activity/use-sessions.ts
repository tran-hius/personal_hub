import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { activityApi } from '../../services/insights-api.ts';

const SESSIONS_KEY = ['sessions'];

export const useSessions = () =>
  useQuery({ queryKey: SESSIONS_KEY, queryFn: activityApi.sessions });

/** Đăng xuất một thiết bị theo mã, hoặc `null` là mọi thiết bị khác. */
export function useRevokeSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | null) =>
      id === null ? activityApi.revokeOtherSessions() : activityApi.revokeSession(id),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: SESSIONS_KEY });
    },
  });
}
