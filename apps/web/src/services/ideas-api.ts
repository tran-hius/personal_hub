import type { AdminArticle, Idea } from '@personal-hub/shared';
import { adminData, adminRequest } from './admin-request.ts';

export const ideasApi = {
  list: () => adminData<Idea[]>('GET', '/ideas'),
  add: (text: string) => adminData<Idea>('POST', '/ideas', { text }),
  remove: (id: string) => adminRequest<undefined>('DELETE', `/ideas/${id}`),
  toDraft: (id: string) => adminData<AdminArticle>('POST', `/ideas/${id}/draft`),
};
