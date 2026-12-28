import type {
  PageMeta,
  SecurityAlert,
  SecuritySummary,
  TestAlertResult,
} from '@personal-hub/shared';
import { adminData, adminRequest } from './admin-request.ts';

type AlertPage = { data: SecurityAlert[]; meta: PageMeta };

export const securityApi = {
  summary: () => adminData<SecuritySummary>('GET', '/security/summary'),
  alerts: (page: number) => adminRequest<AlertPage>('GET', `/security/alerts?page=${page}`),
  markRead: (ids: string[]) => adminRequest<undefined>('POST', '/security/alerts/read', { ids }),
  sendTest: () => adminData<TestAlertResult>('POST', '/security/alerts/test'),
};
