import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { securityApi } from '../../services/security-api.ts';
import { useRecentlyActive } from '../../components/use-recently-active.ts';

const KEY = 'security';
const POLL_MS = 60_000;

const summaryQuery = { queryKey: [KEY, 'summary'], queryFn: securityApi.summary };

/** Tóm tắt đang có, không tự hỏi lại. */
export const useSecuritySummary = () => useQuery(summaryQuery);

/** Hỏi lại mỗi phút khi trang đang được dùng. Chỉ gọi ở một nơi, các nơi khác đọc chung kết quả. */
export function useSecurityWatch() {
  const isActive = useRecentlyActive();
  return useQuery({ ...summaryQuery, refetchInterval: isActive && POLL_MS });
}

export const useSecurityAlerts = (page: number) =>
  useQuery({ queryKey: [KEY, 'alerts', page], queryFn: () => securityApi.alerts(page) });

function useSecurityChange<Input, Output>(change: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSettled: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
}
export const useMarkAlertsRead = () => useSecurityChange(securityApi.markRead);
export const useSendTestAlert = () => useSecurityChange(() => securityApi.sendTest());
