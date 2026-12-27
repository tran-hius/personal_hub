import { isRouteErrorResponse, useRouteError } from 'react-router';
import { NotFound } from './not-found.tsx';
import { sitePaths } from './site-paths.ts';

/** Xảy ra khi bấm vào bài vừa bị gỡ, hoặc mất mạng lúc chuyển trang. */
export function SiteError() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404)
    return (
      <main>
        <NotFound />
      </main>
    );
  return (
    <main className="mx-auto grid max-w-xl gap-4 px-4 py-20">
      <h1 className="text-3xl">This page couldn't be opened</h1>
      <p>Check your connection and reload the page.</p>
      {import.meta.env.DEV && error instanceof Error && (
        <pre className="overflow-x-auto text-sm">{error.message}</pre>
      )}
      <p>
        <a href={sitePaths.home} className="text-link underline">
          Go to home page
        </a>
      </p>
    </main>
  );
}
