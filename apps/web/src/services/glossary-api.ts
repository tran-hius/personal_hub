import type { GlossaryTerm, TermInput } from '@personal-hub/shared';
import { adminData, adminRequest } from './admin-request.ts';

export const glossaryApi = {
  list: () => adminData<GlossaryTerm[]>('GET', '/glossary'),
  add: (input: TermInput) => adminData<GlossaryTerm>('POST', '/glossary', input),
  edit: (id: string, input: TermInput) => adminData<GlossaryTerm>('PUT', `/glossary/${id}`, input),
  remove: (id: string) => adminRequest<undefined>('DELETE', `/glossary/${id}`),
};
