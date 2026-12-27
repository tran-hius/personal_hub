import type {
  AdminSeries,
  AdminTopic,
  Settings,
  SiteBuild,
  UpdateSeriesInput,
  UpdateSettingsInput,
} from '@personal-hub/shared';
import { adminData, adminRequest } from './admin-request.ts';

export const topicsApi = {
  list: () => adminData<AdminTopic[]>('GET', '/topics'),
  create: (name: string) => adminData<AdminTopic>('POST', '/topics', { name }),
  rename: (id: string, name: string) => adminData<AdminTopic>('PATCH', `/topics/${id}`, { name }),
  remove: (id: string) => adminRequest<undefined>('DELETE', `/topics/${id}`),
  reorder: (topicIds: string[]) => adminData<AdminTopic[]>('PUT', '/topics/order', { topicIds }),
};

export const seriesApi = {
  list: () => adminData<AdminSeries[]>('GET', '/series'),
  create: (name: string) => adminData<AdminSeries>('POST', '/series', { name }),
  update: (id: string, input: UpdateSeriesInput) =>
    adminData<AdminSeries>('PATCH', `/series/${id}`, input),
  remove: (id: string) => adminRequest<undefined>('DELETE', `/series/${id}`),
};

export const settingsApi = {
  get: () => adminData<Settings>('GET', '/settings'),
  update: (input: UpdateSettingsInput) => adminData<Settings>('PATCH', '/settings', input),
};

export const siteBuildApi = {
  get: () => adminData<SiteBuild>('GET', '/site-build'),
  request: () => adminData<SiteBuild>('POST', '/site-build'),
};
