import { isRouteErrorResponse, useRouteError } from 'react-router';
import { sitePaths } from './site-paths.ts';

/** Dùng link thường, vì trang 404 tạo sẵn không có JavaScript. */
export const NotFound = () => (
  <div className="mx-auto grid max-w-xl gap-4 px-4 py-16">
    <h1 className="text-4xl">Page not found</h1>
    <p className="text-muted-foreground">
      The post may have been removed, or the address may be incomplete. Try searching for it by
      title.
    </p>
    <p className="flex flex-wrap gap-6">
      <a href={sitePaths.search} className="text-link underline">
        Search posts
      </a>
      <a href={sitePaths.home} className="text-link underline">
        Go to home page
      </a>
    </p>
  </div>
);

/** Bấm vào một bài vừa bị gỡ. Lỗi khác, như mất mạng, thì để khung chung của trang xử lý. */
export function MissingPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;
  throw error;
}
