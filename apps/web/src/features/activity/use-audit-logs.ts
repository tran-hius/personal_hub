import { useQuery } from '@tanstack/react-query';
import { activityApi } from '../../services/insights-api.ts';

export const useAuditLogs = (page: number) =>
  useQuery({ queryKey: ['audit-logs', page], queryFn: () => activityApi.auditLogs(page) });
