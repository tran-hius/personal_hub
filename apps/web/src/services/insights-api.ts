import type { AuditLog, DeviceSession, MediaItem, PageMeta, Stats } from '@personal-hub/shared';
import { adminData, adminRequest } from './admin-request.ts';

type PageOf<T> = { data: T[]; meta: PageMeta };

export const statsApi = {
  get: (days: number) => adminData<Stats>('GET', `/stats?days=${days}`),
};

export const activityApi = {
  auditLogs: (page: number) => adminRequest<PageOf<AuditLog>>('GET', `/audit-logs?page=${page}`),
  sessions: () => adminData<DeviceSession[]>('GET', '/sessions'),
  revokeSession: (id: string) => adminRequest<undefined>('DELETE', `/sessions/${id}`),
  revokeOtherSessions: () => adminRequest<undefined>('DELETE', '/sessions'),
};

export const mediaLibraryApi = {
  list: (page: number) => adminRequest<PageOf<MediaItem>>('GET', `/media?page=${page}`),
};
