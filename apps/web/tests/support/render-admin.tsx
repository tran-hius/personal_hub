import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { createQueryClient } from '../../src/services/query-client.ts';

/** Dựng một trang quản trị với router và bộ nhớ đệm riêng cho từng test. */
export function renderAdmin(path: string, page: ReactNode) {
  const client = createQueryClient();
  const router = createMemoryRouter(
    [
      { path, element: page },
      { path: '*', element: <p>trang khác</p> },
    ],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}
